import { homeResponse } from "../src/web/home-page.js";

export const config = {
  runtime: "edge"
};

export default function handler() {
  return homeResponse();
}
