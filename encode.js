// encode.js
const fs = require("fs");
const key = fs.readFileSync("./assignment-number10-firebase-adminsdk.json", "utf8");
const base64 = Buffer.from(key).toString("base64");