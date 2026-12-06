import { walletConnectConfigResponse } from "../../server/lib/wallet-connect-config.js";

type PagesContext = {
  env?: object;
};

export { walletConnectConfigResponse };

export const onRequestGet = (context: PagesContext) => walletConnectConfigResponse(context.env);
