import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`FlexWrk API listening on port ${env.PORT} (${env.NODE_ENV}, payment=${env.PAYMENT_MODE})`);
});
