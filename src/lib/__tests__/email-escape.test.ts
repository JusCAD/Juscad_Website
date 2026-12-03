import assert from "node:assert/strict";
import { test } from "node:test";
import { teamNotificationTemplate, jobApplicationConfirmationEmail } from "../email-templates.ts";

test("visitor HTML in a contact message is shown as text, not markup (WX-5)", () => {
  const html = teamNotificationTemplate("Contact Inquiry", {
    Name: "<img src=x onerror=alert(1)>",
    Message: '<a href="https://evil.example">Reset your password</a>',
  });
  assert.ok(!html.includes('<a href="https://evil.example">'));
  assert.ok(html.includes("&lt;a href=&quot;https://evil.example&quot;&gt;"));
  assert.ok(!html.includes("<img src=x"));
  assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;"));
});

test("form type and field labels are escaped in the staff email", () => {
  const html = teamNotificationTemplate("<script>x</script>", { "<b>key</b>": 42 });
  assert.ok(!html.includes("<script>x</script>"));
  assert.ok(!html.includes("<b>key</b>"));
  assert.ok(html.includes("&lt;script&gt;x&lt;/script&gt;"));
});

test("applicant name and role are escaped in the confirmation email", () => {
  const html = jobApplicationConfirmationEmail('<img src=x onerror="alert(1)">', "<i>Engineer</i>");
  assert.ok(!html.includes('<img src=x onerror="alert(1)">'));
  assert.ok(!html.includes("<i>Engineer</i>"));
});
