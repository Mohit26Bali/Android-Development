package com.quickcart.quickcart_backend.controller;

import com.quickcart.quickcart_backend.entity.Payment;
import com.quickcart.quickcart_backend.repository.PaymentRepository;
import com.quickcart.quickcart_backend.service.RazorpayGateway;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.regex.Pattern;

// The small web page the app opens in the browser to take the payment.
// It shows Razorpay's payment window, then sends the customer back to the app
// at quickcart://payment with what Razorpay returned. It holds no login and
// no secret: only the public key and the amount, which Razorpay shows anyway.
@RestController
public class PaymentPageController {

    // Razorpay order ids look like order_Abc123XYZ. Nothing else is accepted,
    // so nothing odd can end up inside the page.
    private static final Pattern ORDER_ID = Pattern.compile("order_[A-Za-z0-9]{6,40}");

    private final PaymentRepository paymentRepository;
    private final RazorpayGateway gateway;

    public PaymentPageController(PaymentRepository paymentRepository,
                                 RazorpayGateway gateway) {
        this.paymentRepository = paymentRepository;
        this.gateway = gateway;
    }

    @GetMapping(value = "/pay/{razorpayOrderId}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> page(@PathVariable String razorpayOrderId) {

        if (!ORDER_ID.matcher(razorpayOrderId).matches()) {
            return ResponseEntity.badRequest().body("Invalid payment link");
        }

        Payment payment = paymentRepository
                .findByRazorpayOrderId(razorpayOrderId).orElse(null);
        if (payment == null) {
            return ResponseEntity.status(404).body("Payment not found");
        }

        long amountPaise = payment.getAmount().movePointRight(2)
                .setScale(0, java.math.RoundingMode.HALF_UP).longValue();

        String html = TEMPLATE
                .replace("__KEY__", gateway.keyId().replaceAll("[^A-Za-z0-9_]", ""))
                .replace("__ORDER__", razorpayOrderId)
                .replace("__AMOUNT__", Long.toString(amountPaise))
                .replace("__DESC__", "QuickCart order #" + payment.getOrder().getId());

        return ResponseEntity.ok().contentType(MediaType.TEXT_HTML).body(html);
    }

    private static final String TEMPLATE = """
            <!doctype html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>QuickCart payment</title>
              <style>
                body { font-family: sans-serif; background: #f5f5f5; color: #1f2933;
                       display: flex; align-items: center; justify-content: center;
                       min-height: 100vh; margin: 0; text-align: center; }
                .box { padding: 24px; }
                button { background: #00796b; color: #fff; border: 0; border-radius: 10px;
                         padding: 14px 28px; font-size: 16px; font-weight: bold; }
              </style>
            </head>
            <body>
              <div class="box">
                <h2>QuickCart</h2>
                <p id="msg">Opening the secure payment window...</p>
                <button id="again" style="display:none">Pay now</button>
              </div>
              <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
              <script>
                var ORDER = "__ORDER__";
                function back(status, extra) {
                  var q = "status=" + status + "&razorpay_order_id=" + encodeURIComponent(ORDER);
                  for (var k in (extra || {})) { q += "&" + k + "=" + encodeURIComponent(extra[k]); }
                  window.location.href = "quickcart://payment?" + q;
                }
                function start() {
                  if (typeof Razorpay === "undefined") {
                    document.getElementById("msg").textContent =
                      "Could not load the payment window. Check your internet connection.";
                    var b = document.getElementById("again");
                    b.style.display = "inline-block";
                    b.onclick = function () { window.location.reload(); };
                    return;
                  }
                  // A failed try is NOT the end: Razorpay shows "Retry payment" in its
                  // own window. Remember the reason, and only report it when the
                  // customer closes the window without paying.
                  var lastError = null;
                  var rzp = new Razorpay({
                    key: "__KEY__",
                    amount: __AMOUNT__,
                    currency: "INR",
                    order_id: ORDER,
                    name: "QuickCart",
                    description: "__DESC__",
                    theme: { color: "#00796b" },
                    handler: function (r) {
                      back("success", {
                        razorpay_payment_id: r.razorpay_payment_id,
                        razorpay_signature: r.razorpay_signature
                      });
                    },
                    modal: {
                      ondismiss: function () {
                        if (lastError) { back("failed", { reason: lastError }); }
                        else { back("cancelled"); }
                      }
                    }
                  });
                  rzp.on("payment.failed", function (r) {
                    lastError = (r.error && r.error.description) || "Payment failed";
                  });
                  rzp.open();
                }
                window.onload = start;
              </script>
            </body>
            </html>
            """;
}
