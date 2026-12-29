/** Plain frame for the emails people get about their own account. */
export const accountEmail = (body: string, footer: string) => `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Texas Cheap Flights</title></head>
<body style="margin:0;padding:0;background:#f6efe1;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6efe1;"><tr><td align="center" style="padding:28px 14px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffdf7;border-radius:16px;">
      <tr><td style="padding:28px 28px 0;"><img src="https://texascheapflights.com/logo-light.png" alt="Texas Cheap Flights" width="150" style="display:block;width:150px;height:auto;border:0;"></td></tr>
      <tr><td style="padding:22px 28px 30px;font-family:Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#1b2a3d;">${body}</td></tr>
    </table>
    <p style="max-width:560px;margin:18px auto 0;font-family:Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#4a5a6c;">${footer}</p>
  </td></tr></table>
</body>
</html>`;
