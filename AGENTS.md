Public resource reads are limited to the study materials and project categories shown on the public Resources page, preserving its listings while keeping other categories private.

Administrator access is granted only through stored roles; both admin levels can edit portfolio content, while only super admins can change administrator access.
Activity history is recorded by database triggers and restricted to admin roles so coverage does not depend on individual interface actions.
Administrator invitations use a JWT-verified serverless function so service credentials never reach the browser.