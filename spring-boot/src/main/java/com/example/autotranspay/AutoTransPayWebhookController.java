package com.example.autotranspay;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** AutoTransPay 웹훅 — 원문(String)으로 받아 서명 검증 후 처리 */
@RestController
public class AutoTransPayWebhookController {
  private final ObjectMapper om = new ObjectMapper();
  private final String secret = System.getenv("AUTOTRANSPAY_WEBHOOK_SECRET");

  @PostMapping(value = "/api/webhooks/autotranspay", consumes = "application/json")
  public ResponseEntity<?> handle(@RequestBody String raw,
      @RequestHeader(value = "AutoTransPay-Signature", required = false) String sig) throws Exception {
    if (!verify(raw, sig)) return ResponseEntity.status(400).body(Map.of("error", "invalid signature"));
    JsonNode event = om.readTree(raw);
    // TODO: event.get("id") 로 멱등 처리
    if ("deposit.matched".equals(event.get("type").asText())) {
      String orderNumber = event.at("/data/order/order_number").asText();
      // TODO: orderNumber 주문을 결제완료로 변경. 취소된 주문이면 return ResponseEntity.status(409)...
    }
    return ResponseEntity.ok(Map.of("received", true));
  }

  private boolean verify(String raw, String header) throws Exception {
    if (secret == null || header == null) return false;
    Map<String, String> p = new HashMap<>();
    for (String kv : header.split(",")) { String[] s = kv.trim().split("=", 2); if (s.length == 2) p.put(s[0], s[1]); }
    long t = Long.parseLong(p.getOrDefault("t", "0"));
    if (t == 0 || Math.abs(System.currentTimeMillis() / 1000 - t) > 300) return false;
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
    byte[] h = mac.doFinal((t + "." + raw).getBytes(StandardCharsets.UTF_8));
    StringBuilder hex = new StringBuilder();
    for (byte b : h) hex.append(String.format("%02x", b));
    return MessageDigest.isEqual(hex.toString().getBytes(), p.getOrDefault("v1", "").getBytes());
  }
}
