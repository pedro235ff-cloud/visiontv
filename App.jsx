import { useState } from "react";
import Home from "./pages/Home";
import Player from "./pages/Player";

export default function App() {
  const [selected, setSelected] = useState(null);

  return selected ? (
    <Player item={selected} setSelected={setSelected} />
  ) : (
    <Home setSelected={setSelected} />
  );
}