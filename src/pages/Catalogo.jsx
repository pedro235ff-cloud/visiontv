import { useEffect, useState } from "react";
import supabase from "./supabaseClient";

export default function Catalogo() {
  const [conteudos, setConteudos] = useState([]);
  const [categoria, setCategoria] = useState("inicio");
  const [selected, setSelected] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [hoverItem, setHoverItem] = useState(null);

  // 🔥 UPLOAD STATES
  const [uploading, setUploading] = useState(false);
  const [uploadUrl, setUploadUrl] = useState("");

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from("contents").select("*");
      if (data) setConteudos(data);
    }
    load();
  }, []);

  const filmes = [...conteudos]
    .filter((i) => i.type === "filme")
    .sort((a, b) => a.title.localeCompare(b.title));

  const series = [...conteudos]
    .filter((i) => i.type === "serie")
    .sort((a, b) => a.title.localeCompare(b.title));

  const canais = [...conteudos]
    .filter((i) => i.type === "canal")
    .sort((a, b) => a.title.localeCompare(b.title));

  const abrir = (item) => {
    setSelected(item);
    setPlaying(false);
  };

  const assistir = () => setPlaying(true);

  const fechar = () => {
    setSelected(null);
    setPlaying(false);
  };

  useEffect(() => {
    document.body.style.overflow = selected ? "hidden" : "auto";
  }, [selected]);

  return (
    <div style={styles.page}>

      {/* HEADER */}
      <div style={styles.header}>
        <h1 style={styles.logo}>VISION TV</h1>

        <div style={styles.menu}>
          <span onClick={() => setCategoria("inicio")}>INÍCIO</span>
          <span onClick={() => setCategoria("filme")}>FILMES</span>
          <span onClick={() => setCategoria("serie")}>SÉRIES</span>
          <span onClick={() => setCategoria("canal")}>CANAIS</span>
        </div>

        <div>
          <span onClick={() => setSearchOpen(!searchOpen)}>🔍</span>

          {searchOpen && (
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={styles.input}
              placeholder="Pesquisar..."
            />
          )}
        </div>
      </div>

      {/* 🔥 UPLOAD BUTTON */}
      <button
        onClick={() => document.getElementById("fileInput").click()}
        style={{
          position: "fixed",
          bottom: 20,
          left: 20,
          background: "red",
          color: "#fff",
          padding: "10px 14px",
          border: "none",
          borderRadius: 6,
          cursor: "pointer",
          zIndex: 9999,
          fontWeight: "bold"
        }}
      >
        UPLOAD
      </button>

      {/* FILE INPUT */}
      <input
        id="fileInput"
        type="file"
        style={{ display: "none" }}
        onChange={async (e) => {
          const file = e.target.files[0];
          if (!file) return;

          try {
            setUploading(true);

            const formData = new FormData();
            formData.append("file", file);

            const res = await fetch("http://localhost:3001/upload", {
              method: "POST",
              body: formData,
            });

            const data = await res.json();

            setUploadUrl(data.url);

            alert("UPLOAD FEITO!\n\nURL:\n" + data.url);

          } catch (err) {
            alert("Erro no upload");
          } finally {
            setUploading(false);
          }
        }}
      />

      {/* UPLOAD STATUS */}
      {uploading && (
        <div style={styles.uploading}>
          Enviando para R2...
        </div>
      )}

      {/* URL BOX */}
      {uploadUrl && (
        <div style={styles.urlBox}>
          <p>URL:</p>
          <input
            value={uploadUrl}
            readOnly
            onClick={(e) => e.target.select()}
            style={{ width: "100%" }}
          />
        </div>
      )}

      {/* BANNER */}
      {categoria === "inicio" && !selected && (
        <div style={styles.banner}>
          <img src="/VISIONTV.png" style={styles.bannerBg} />
        </div>
      )}

      {/* FILMES + SERIES */}
      <div style={styles.grid}>

        {(categoria === "inicio" || categoria === "filme") &&
          filmes.map((item) => (
            <div
              key={item.id}
              style={styles.card}
              onClick={() => abrir(item)}
            >
              <img src={item.thumbnail} style={styles.img} />
              <p style={styles.text}>{item.title}</p>
            </div>
          ))}

        {(categoria === "inicio" || categoria === "serie") &&
          series.map((item) => (
            <div
              key={item.id}
              style={styles.card}
              onClick={() => abrir(item)}
            >
              <img src={item.thumbnail} style={styles.img} />
              <p style={styles.text}>{item.title}</p>
            </div>
          ))}

      </div>

      {/* CANAIS */}
      {(categoria === "inicio" || categoria === "canal") && (
        <div style={styles.canaisRow}>
          {canais.map((item) => (
            <div
              key={item.id}
              style={styles.canalCard}
              onClick={() => abrir(item)}
            >
              <img src={item.thumbnail} style={styles.canalImg} />
            </div>
          ))}
        </div>
      )}

      {/* PLAYER */}
      {selected && (
        <div style={styles.overlay}>
          <div style={styles.player}>

            {!playing && (
              <>
                <img src={selected.thumbnail} style={styles.bigImg} />
                <h2>{selected.title}</h2>

                <button style={styles.btn} onClick={assistir}>
                  ▶ ASSISTIR
                </button>
              </>
            )}

            {playing && (
              <video src={selected.url} controls autoPlay style={styles.video} />
            )}

            <button style={styles.closeBtn} onClick={fechar}>
              FECHAR
            </button>

          </div>
        </div>
      )}

    </div>
  );
}

/* STYLES */
const styles = {
  page: { background: "#000", color: "#fff", minHeight: "100vh" },

  header: { display: "flex", justifyContent: "space-between", padding: 10 },

  logo: { color: "red", fontSize: 26, fontWeight: "bold" },

  menu: { display: "flex", gap: 10 },

  input: { padding: 5 },

  banner: { width: "100%", height: "50vh" },

  bannerBg: { width: "100%", height: "100%", objectFit: "cover" },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(9, 1fr)",
    gap: 10,
    padding: 20,
  },

  card: { cursor: "pointer" },

  img: { width: "100%", aspectRatio: "2/3", objectFit: "cover" },

  text: { textAlign: "center", fontSize: 12 },

  canaisRow: {
    display: "grid",
    gridTemplateColumns: "repeat(6, 1fr)",
    gap: 10,
    padding: 20,
  },

  canalCard: { cursor: "pointer" },

  canalImg: { width: "100%", height: 120, objectFit: "cover" },

  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.9)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },

  player: { background: "#111", padding: 20 },

  bigImg: { width: 300 },

  btn: { background: "red", padding: 10 },

  video: { width: "100%" },

  closeBtn: { marginTop: 10 },

  uploading: {
    position: "fixed",
    bottom: 80,
    left: 20,
    background: "#111",
    padding: 10,
    borderRadius: 6,
  },

  urlBox: {
    position: "fixed",
    bottom: 130,
    left: 20,
    background: "#222",
    padding: 10,
    borderRadius: 6,
    width: 300,
  },
};