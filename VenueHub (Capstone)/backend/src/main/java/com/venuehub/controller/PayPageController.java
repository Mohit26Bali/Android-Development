package com.venuehub.controller;

import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import com.venuehub.entity.Payment;
import com.venuehub.entity.PaymentStatus;
import com.venuehub.payment.PaymentGateway;
import com.venuehub.repository.PaymentRepository;

/**
 * The page the app opens to pay with Razorpay: a small web page that starts Razorpay's own checkout for one order.
 *
 * Linked to: PaymentResponse.payUrl ("/pay/{orderId}"), PaymentController (the page reports the result there).
 * Why a web page: Razorpay's phone SDK cannot run inside Expo Go, but its web checkout runs in any browser, so the
 * same flow works on every phone with no extra install. The page holds only the public key, the amount and the order
 * id (all already known to the member). It never holds a secret. Public, because a browser tab has no login.
 */
@RestController
public class PayPageController {

    private static final Pattern SAFE = Pattern.compile("[A-Za-z0-9_]{1,60}"); // also keeps the values safe to place in the page

    private final PaymentRepository payments;
    private final PaymentGateway gateway;

    public PayPageController(PaymentRepository payments, PaymentGateway gateway) {
        this.payments = payments;
        this.gateway = gateway;
    }

    @GetMapping(value = "/pay/{orderId}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> page(@PathVariable String orderId) {
        Payment p = SAFE.matcher(orderId).matches() ? payments.findByProviderOrderId(orderId).orElse(null) : null;
        if (p == null || !"razorpay".equals(p.getProvider()) || !SAFE.matcher(gateway.publicKey()).matches()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(shell("Not found", "<p>This payment link is not valid.</p>"));
        }
        if (p.getStatus() != PaymentStatus.CREATED) {
            return ResponseEntity.ok(shell("Already paid", "<p>This booking has already been paid. You can go back to the VenueHub app.</p>"));
        }
        String script = """
                <p id="msg">Opening the payment window...</p>
                <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
                <script>
                function done(text) { document.getElementById("msg").textContent = text; }
                var options = {
                  key: "%s", amount: %d, currency: "INR", name: "VenueHub", description: "Facility booking", order_id: "%s",
                  handler: function (r) {
                    fetch("/api/v1/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }) })
                      .then(function (res) { done(res.ok ? "Payment received. You can go back to the VenueHub app." : "We could not confirm the payment. Please check My bookings in the app."); })
                      .catch(function () { done("We could not reach the server. Please check My bookings in the app."); });
                  },
                  modal: { ondismiss: function () { done("The payment was not completed. You can go back to the app and try again."); } }
                };
                new Razorpay(options).open();
                </script>
                """.formatted(gateway.publicKey(), p.getAmountPaise(), p.getProviderOrderId());
        return ResponseEntity.ok(shell("Pay for your booking", script));
    }

    private static String shell(String title, String body) {
        return "<!doctype html><html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
                + "<title>" + title + "</title></head><body style=\"font-family:sans-serif;padding:24px;color:#1B2A30\"><h2>VenueHub</h2>" + body + "</body></html>";
    }
}
