import { createContext } from "react";
export const Trip = createContext({
  exit: () => {},
  advance: () => {},
  nextLabel: "",
  reduced: false,
  hasNext: false,
});
