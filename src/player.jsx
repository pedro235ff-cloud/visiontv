export default function Player({ item, setSelected }) {
  if (!item) return null;

  return (
    <div style={{ background: "#000", color: "#fff", height: "100vh", padding: 20 }}>
      <h2>{item.title}</h2>

      <video
        src={item.url}
        controls
        autoPlay
        style={{ width: "100%", maxHeight: "80vh" }}
      />

      <button onClick={() => setSelected(null)}>
        Voltar
      </button>
    </div>
  );
}