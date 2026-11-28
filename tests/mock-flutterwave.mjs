// Stand-in for the Flutterwave API, used only by tests/payments.test.mjs.
// Behaves like Flutterwave Standard: POST /v3/payments -> hosted link; GET /v3/transactions/:id/verify.
import http from "node:http";

export function startMockFlutterwave(port, secret) {
  const txs = new Map(); // id -> transaction
  const requests = [];
  let nextId = 9000001;
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    const json = (code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
    const auth = req.headers.authorization === `Bearer ${secret}`;
    if (req.method === "POST" && url.pathname === "/v3/payments") {
      if (!auth) return json(401, { status: "error", message: "Invalid authorization key" });
      let raw = ""; for await (const c of req) raw += c;
      const body = JSON.parse(raw);
      requests.push(body);
      const link = `http://localhost:${port}/checkout?${new URLSearchParams({ tx_ref: body.tx_ref, amount: String(body.amount), currency: body.currency, redirect: body.redirect_url, options: body.payment_options })}`;
      return json(200, { status: "success", message: "Hosted Link", data: { link } });
    }
    if (req.method === "GET" && url.pathname === "/checkout") {
      // Simulates the customer approving the MoMo prompt / entering card details.
      // ?pay=<amount> lets a test pay a different amount; ?outcome=cancelled simulates the customer cancelling.
      const outcome = url.searchParams.get("outcome") || "successful";
      const redirect = new URL(url.searchParams.get("redirect"));
      redirect.searchParams.set("tx_ref", url.searchParams.get("tx_ref"));
      if (outcome === "successful") {
        const id = String(nextId++);
        txs.set(id, { id: Number(id), tx_ref: url.searchParams.get("tx_ref"), amount: Number(url.searchParams.get("pay") || url.searchParams.get("amount")), currency: url.searchParams.get("currency"), status: "successful", payment_type: url.searchParams.get("options") });
        redirect.searchParams.set("transaction_id", id);
      }
      redirect.searchParams.set("status", outcome);
      res.writeHead(302, { Location: redirect.toString() });
      return res.end();
    }
    const m = url.pathname.match(/^\/v3\/transactions\/(\d+)\/verify$/);
    if (req.method === "GET" && m) {
      if (!auth) return json(401, { status: "error", message: "Invalid authorization key" });
      const tx = txs.get(m[1]);
      return tx ? json(200, { status: "success", data: tx }) : json(404, { status: "error", message: "No transaction was found for this id" });
    }
    json(404, { status: "error" });
  });
  return new Promise((resolve) => server.listen(port, () => resolve({ server, txs, requests })));
}
