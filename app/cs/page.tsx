import type { Metadata } from "next";
import CSClient from "./CSClient";

export const metadata: Metadata = {
  title: "Computer Science",
  description: "Henry Kanaskie's software work: machine learning, optimization and embedded systems, with the projects behind them and where each one stands.",
};

export default function CSPage() {
  return <CSClient />;
}
