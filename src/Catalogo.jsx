import { useEffect, useRef, useState, memo } from "react";
import supabase from "./supabaseClient";

const FileiraDeConteudo = memo(({ titulo, grupo, prefix, idx, onSelect, scrollRef }) => {
  if (!grupo || grupo.length === 0) return null;
  const rowKey = `${prefix}-${idx}`;

  return (
    <div style={{ position: "relative", padding: "0 40px", margin: "35px 0" }}>
      <h2 style={{ fontSize: 20, fontWeight: "700", marginBottom: 10, color: "#fff", paddingLeft: 5 }}>{titulo}</h2>
      
      <div style={{ position: "relative" }}>
        <button 
          style={{ position: "absolute", top: 0, bottom: 0, width: 40, background: "rgba(7,12,20,0.85)", border: "none", color: "#fff", fontSize: 28, cursor: "pointer", zIndex: 10, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)", left: -40 }} 
          onClick={() => scrollRef(rowKey, "left")}
        >
          ‹
        </button>
        
        <div 
          ref={(el) => scrollRef(rowKey, "set", el)} 
          style={{ display: "flex", gap: 14, overflowX: "auto", padding: "10px 0", scrollbarWidth: "none" }}
        >
          {grupo.map((item) => (
            <div key={`${prefix}-${item?.id || item?.title}`} className="card-animado" style={{ minWidth: 160, maxWidth: 160, cursor: "pointer", transition: "transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)" }} onClick={() => onSelect(item)}>
              <img src={item?.thumbnail || "https://via.placeholder.com/400x600?text=Sem+Capa"} style={{ width: "100%", height: 240, objectFit: "cover", borderRadius: "6px" }} alt="" />
              <div style={{ fontSize: 13, marginTop: 7, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#ccc" }}>{item?.title}</div>
            </div>
          ))}
        </div>

        <button 
          style={{ position: "absolute", top: 0, bottom: 0, width: 40, background: "rgba(7,12,20,0.85)", border: "none", color: "#fff", fontSize: 28, cursor: "pointer", zIndex: 10, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)", right: -40 }} 
          onClick={() => scrollRef(rowKey, "right")}
        >
          ›
        </button>
      </div>
    </div>
  );
});

export default function CatalogoEPlayer() {
  const [conteudos, setConteudos] = useState([]);
  const [categoria, setCategoria] = useState("inicio");
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");
  const [porcentagemUpload, setPorcentagemUpload] = useState(0);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [selectedContent, setSelectedContent] = useState(null);
  const [activeMediaId, setActiveMediaId] = useState("");
  const [activeMediaTitle, setActiveMediaTitle] = useState("");
  const [quality, setQuality] = useState("1080p");
  const [playerOpen, setPlayerOpen] = useState(false);
  const [currentVideoUrl, setCurrentVideoUrl] = useState("");
  const [showControls, setShowControls] = useState(true);
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [continuarAssistindoIds, setContinuarAssistindoIds] = useState([]);
  const [marcaFiltro, setMarcaFiltro] = useState("");
  
  const [verEpisodios, setVerEpisodios] = useState(false);
  const [temporadaSelecionada, setTemporadaSelecionada] = useState(1);
  const [episodiosReais, setEpisodiosReais] = useState([]);

  const isScrolling = useRef(false);
  const fileInputRef = useRef(null);
  const rowRefs = useRef({});
  const videoRef = useRef(null);
  const playerContainerRef = useRef(null);
  const controlsTimeoutRef = useRef(null);

  const marcas = [
    { id: "netflix", logoUrl: "https://i1.wp.com/pngimg.com/uploads/netflix/netflix_PNG33.png", label: "NETFLIX" },
    { id: "disney", logoUrl: "https://toppng.com/uploads/thumbnail/walt-disney-logo-png-free-11662026407hnxmxjqzvc.png", label: "Disney" },
    { id: "max", logoUrl: "https://www.citypng.com/public/uploads/small/11663461912geievrnd6xkm6osvpg59z4tgrjdvrddplm0yaoavnu5r3ebpst32tcoqjqtcj3xt0gilfvmnekvqxo6iotaglmvqcvcaakcwr3rc.png", label: "max" },
    { id: "marvel", logoUrl: "https://cdn.phototourl.com/free/2026-07-03-657f2744-9cb3-41f4-9f0c-a33679de3745.png", label: "MARVEL" },
    { id: "paramount", logoUrl: "https://cdn.phototourl.com/free/2026-07-03-b7e5a94d-fad6-44eb-9703-1a137e890190.png", label: "PARAMOUNT", customScale: { maxWidth: "100%", maxHeight: "95%" } },
    { id: "universal", logoUrl: "https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/99b10265-2cee-496b-a680-4162f37ae360/dcn6ysl-53947cb3-b981-4ab6-ba01-caaa83923a48.png/v1/fill/w_1024,h_613,strp/universal_logo_white_by_jasonfrazier2_dcn6ysl-fullview.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9NjEzIiwicGF0aCI6IlwvZlwvOTliMTAyNjUtMmNlZS00OTZiLWE2ODAtNDE2MmYzN2FlMzYwXC9kY242eXNsLTUzOTQ3Y2IzLWI5ODEtNGFiNi1iYTAxLWNhYWE4MzkyM2E0OC5wbmciLCJ3aWR0aCI6Ijw9MTAyNCJ9XV0sImF1ZCI6WyJ1cm46c2VydmljZTppbWFnZS5vcGVyYXRpb25zIl19._iCq1Gw_yvjYRRcj2N2YtqSjeIPhLckV99cgxEvf1hE", label: "UNIVERSAL", customScale: { maxWidth: "95%", maxHeight: "90%" } },
  ];

  async function carregarEpisodios(serieId) {
    const { data, error } = await supabase
      .from("episodios")
      .select("*")
      .eq("serie_id", serieId)
      .order("temporada", { ascending: true })
      .order("numero", { ascending: true });

    if (!error && data) {
      setEpisodiosReais(data);
      return data;
    }
    return [];
  }

  async function fetchAllData() {
    const { data: listaFilmes } = await supabase.from("filmes").select("*");
    const { data: listaSeries } = await supabase.from("series").select("*");

    const filmesFormatados = Array.isArray(listaFilmes) 
      ? listaFilmes.map(f => ({ ...f, type: f.type || "filme" })) 
      : [];

    const seriesFormatadas = Array.isArray(listaSeries) 
      ? listaSeries.map(s => ({ ...s, type: "serie" })) 
      : [];

    setConteudos([...filmesFormatados, ...seriesFormatadas]);
  }

  useEffect(() => {
    async function load() {
      await fetchAllData();
      carregarHistoricoAssistidos();
    }
    load();
  }, []);

  useEffect(() => {
    const banners = conteudos.filter(i => i?.banner);
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [conteudos]);

  const carregarHistoricoAssistidos = () => {
    const ids = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("progress-")) {
        const id = key.replace("progress-", "");
        if (id) ids.push(id);
      }
    }
    setContinuarAssistindoIds(ids);
  };

  const handleScrollRef = (key, action, el) => {
    if (action === "set") {
      rowRefs.current[key] = el;
      return;
    }
    const target = rowRefs.current[key];
    if (!target || isScrolling.current) return;
    isScrolling.current = true;
    const amount = target.clientWidth * 0.75;
    const targetPos = action === "left" ? target.scrollLeft - amount : target.scrollLeft + amount;
    target.scrollTo({ left: targetPos, behavior: "smooth" });
    setTimeout(() => { isScrolling.current = false; }, 400);
  };

  const handleUploadFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadStatus("enviando");
    setPorcentagemUpload(0);

    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        const pct = Math.round((event.loaded / event.total) * 100);
        setPorcentagemUpload(pct);
      }
    });

    xhr.addEventListener("load", async () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        setUploadStatus("sucesso");
        setPorcentagemUpload(100);
        await fetchAllData();
      } else {
        setUploadStatus("erro");
      }
      resetUploadBadge();
    });

    xhr.addEventListener("error", () => {
      setUploadStatus("erro");
      resetUploadBadge();
    });

    const resetUploadBadge = () => {
      setTimeout(() => {
        setUploadStatus("");
        setPorcentagemUpload(0);
      }, 5000);
    };

    try {
      xhr.open("POST", "http://localhost:3001/upload");
      xhr.send(formData);
    } catch (err) {
      setUploadStatus("erro");
      resetUploadBadge();
    }
    
    e.target.value = "";
  };

  const handleWatch = async (item) => {
    if (!item) return;

    if (item.type !== "serie" && (item.video_url || item.url || item.video)) {
      dispararPlayer((item.id || item.title).toString(), item.title || "Assistindo Agora", item.video_url || item.url || item.video);
      return;
    }

    if (item.type === "serie") {
      const listaEps = await carregarEpisodios(item.id);
      if (!listaEps || listaEps.length === 0) {
        alert("Esta série ainda não possui episódios cadastrados.");
        return;
      }

      let epParaDarPlay = null;
      let tempoSalvo = 0;

      let ultimoEpAssistido = null;

      listaEps.forEach(ep => {
        const progressoKey = `progress-ep-${ep.id}`;
        const tempo = localStorage.getItem(progressoKey);
        if (tempo !== null) {
          ultimoEpAssistido = ep;
        }
      });

      if (ultimoEpAssistido) {
        const progressoKey = `progress-ep-${ultimoEpAssistido.id}`;
        tempoSalvo = parseFloat(localStorage.getItem(progressoKey) || "0");
        const duracaoSalva = parseFloat(localStorage.getItem(`duration-ep-${ultimoEpAssistido.id}`) || "0");

        if (duracaoSalva > 0 && (duracaoSalva - tempoSalvo < 30)) {
          const indexAtual = listaEps.findIndex(e => e.id === ultimoEpAssistido.id);
          if (indexAtual !== -1 && indexAtual + 1 < listaEps.length) {
            epParaDarPlay = listaEps[indexAtual + 1];
            tempoSalvo = 0;
          } else {
            epParaDarPlay = ultimoEpAssistido;
            tempoSalvo = 0;
          }
        } else {
          epParaDarPlay = ultimoEpAssistido;
        }
      } else {
        epParaDarPlay = listaEps[0];
        tempoSalvo = 0;
      }

      if (epParaDarPlay) {
        const tituloCompleto = `${item.title} - T${epParaDarPlay.temporada}:E${epParaDarPlay.numero} (${epParaDarPlay.title})`;
        const videoUrl = epParaDarPlay.video_url || epParaDarPlay.url || epParaDarPlay.video;
        
        dispararPlayer(`ep-${epParaDarPlay.id}`, tituloCompleto, videoUrl, tempoSalvo);
      }
    }
  };

  const dispararPlayer = (id, titulo, url, tempoInicial = 0) => {
    setActiveMediaId(id);
    setActiveMediaTitle(titulo);
    setCurrentVideoUrl(url);
    setPlayerOpen(true);
    setIsPlaying(true);
    setSelectedContent(null);
    setVerEpisodios(false);
    
    setTimeout(() => {
      if (videoRef.current && tempoInicial > 0) {
        videoRef.current.currentTime = tempoInicial;
      }
    }, 300);
  };

  const resetControlsTimeout = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
    resetControlsTimeout();
  };

  const skipTime = (amount) => {
    if (videoRef.current) {
      videoRef.current.currentTime += amount;
      resetControlsTimeout();
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      setCurrentTime(current);
      localStorage.setItem(`progress-${activeMediaId}`, current.toString());
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      const totalDur = videoRef.current.duration;
      setDuration(totalDur);
      localStorage.setItem(`duration-${activeMediaId}`, totalDur.toString());
      
      const savedTime = localStorage.getItem(`progress-${activeMediaId}`);
      if (savedTime) videoRef.current.currentTime = parseFloat(savedTime);
    }
  };

  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) playerContainerRef.current.requestFullscreen();
    else document.exitFullscreen();
  };

  const chunkArray = (arr, size = 17) => {
    const chunks = [];
    for (let i = 0; i < arr.length; i += size) chunks.push(arr.slice(i, i + size));
    return chunks;
  };

  const formatTime = (time) => {
    if (isNaN(time)) return "00:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const safeConteudos = Array.isArray(conteudos) ? conteudos : [];
  const termo = search.toLowerCase();
  const exibirUpload = search.trim() === "admin123";

  const filterItems = (type) => safeConteudos.filter(i => {
    const matchesType = i?.type === type;
    const matchesSearch = exibirUpload || !termo || i?.title?.toLowerCase().includes(termo);
    const matchesMarca = !marcaFiltro || 
      (i?.brand && i.brand.toLowerCase() === marcaFiltro) || 
      (i?.title && i.title.toLowerCase().includes(marcaFiltro)) ||
      (i?.description && i.description.toLowerCase().includes(marcaFiltro));

    return matchesType && matchesSearch && matchesMarca;
  }).sort((a,b) => a.title.localeCompare(b.title));

  const itemsContinuar = safeConteudos.filter(item => continuarAssistindoIds.includes((item?.id || item?.title).toString()));
  const chunksContinuar = chunkArray(itemsContinuar, 17);
  const chunksFilmes = chunkArray(filterItems("filme"), 17);
  const chunksSeries = chunkArray(filterItems("serie"), 17);
  const chunksCanais = chunkArray(filterItems("canal"), 17);

  const bannerItems = safeConteudos.filter(i => i?.banner);
  const currentBanner = bannerItems[bannerIndex];

  const handleBotaoEpisodios = () => {
    if (!verEpisodios && selectedContent) {
      carregarEpisodios(selectedContent.id);
    }
    setVerEpisodios(!verEpisodios);
  };

  const styles = {
    globalCss: `
      html, body { margin: 0; padding: 0; background: #070c14 !important; overflow-x: hidden; scrollbar-width: none; }
      div::-webkit-scrollbar { display: none !important; }
      .card-animado:hover { transform: scale(1.08) !important; filter: brightness(1.15); z-index: 5; }
      
      .card-marca {
        flex: 1;
        min-width: 130px;
        height: 80px;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.06);
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 10px;
        box-sizing: border-box;
        transition: transform 0.2s cubic-bezier(0.25, 0.8, 0.25, 1), background 0.2s ease, border-color 0.2s ease;
      }
      .card-marca img {
        max-width: 85%;
        max-height: 70%;
        object-fit: contain;
        filter: brightness(0.85) grayscale(0.2);
        transition: filter 0.2s ease;
      }
      .card-marca:hover {
        transform: scale(1.05);
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(255, 255, 255, 0.25);
      }
      .card-marca:hover img {
        filter: brightness(1) grayscale(0);
      }
      .card-marca-active {
        background: rgba(255, 255, 255, 0.12) !important;
        border-color: #ff0000 !important;
      }
      .card-marca-active img {
        filter: brightness(1) grayscale(0) !important;
      }
      .item-episodio:hover {
        background: rgba(255,255,255,0.05);
      }
    `,
    page: { background: "#070c14", color: "#ffffff", minHeight: "100vh", fontFamily: "'Segoe UI', Roboto, sans-serif" },
    nav: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "15px 40px", background: "rgba(7,12,20,0.96)", position: "sticky", top: 0, zIndex: 100, borderBottom: "1px solid rgba(255,255,255,0.06)" },
    logo: { fontSize: 24, fontWeight: "900", cursor: "pointer" },
    menuPill: { display: "flex", background: "rgba(255,255,255,0.06)", padding: "4px 16px", borderRadius: "30px", gap: 10 },
    navLink: { color: "#8a8a8a", cursor: "pointer", fontSize: 14, padding: "8px 16px", borderRadius: "20px" },
    navLinkActive: { color: "#ffffff", background: "rgba(255,255,255,0.15)" },
    uploadBtn: { background: "#ff0000", border: "none", color: "#fff", padding: "8px 16px", borderRadius: "20px", cursor: "pointer", fontWeight: "bold" },
    hero: { position: "relative", height: "55vh", display: "flex", alignItems: "flex-end", padding: "0 40px 40px 40px", backgroundSize: "cover", backgroundPosition: "center", transition: "background-image 0.8s ease-in-out" },
    heroOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "linear-gradient(to top, #070c14, transparent 70%), linear-gradient(to right, rgba(7,12,20,0.8), transparent)" },
    heroContent: { position: "relative", zIndex: 2, maxWidth: 600 },
    
    modalOverlay: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2000, overflowY: "auto", padding: "40px 0" },
    modalCard: { width: "100%", maxWidth: 650, background: "#111622", position: "relative", borderRadius: "12px", overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,0.5)" },
    modalInfo: { padding: "25px", textAlign: "left" },

    playerFullscreen: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "#000", zIndex: 9999, display: "flex", flexDirection: "column" },
    videoOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "linear-gradient(to top, rgba(0,0,0,0.85), transparent 30%, transparent 70%, rgba(0,0,0,0.75))", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 40, transition: "opacity 0.3s ease" },
  };

  return (
    <div style={styles.page}>
      <style>{styles.globalCss}</style>
      
      {/* HEADER */}
      <div style={styles.nav}>
        <div style={styles.logo} onClick={() => { setCategoria("inicio"); setMarcaFiltro(""); }}>VISION<span style={{ color: "#ff0000" }}>TV</span></div>
        <div style={styles.menuPill}>
          {["inicio", "filme", "serie", "canal"].map(cat => (
            <div key={cat} onClick={() => { setCategoria(cat); setMarcaFiltro(""); }} style={{ ...styles.navLink, ...(categoria === cat ? styles.navLinkActive : {}) }}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 15, alignItems: "center" }}>
          <button onClick={() => setSearchOpen(!searchOpen)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          </button>
          <input type="file" ref={fileInputRef} style={{ display: "none" }} onChange={handleUploadFile} />
          {exibirUpload && <button onClick={() => fileInputRef.current.click()} style={styles.uploadBtn}>UPLOAD</button>}
        </div>
      </div>

      {/* STATUS DO UPLOAD */}
      {uploadStatus && (
        <div style={{ 
          padding: "12px 40px", 
          background: uploadStatus === "erro" ? "#2a080c" : uploadStatus === "sucesso" ? "#092412" : "#111", 
          color: uploadStatus === "erro" ? "#ff6b6b" : uploadStatus === "sucesso" ? "#61e08d" : "#fff", 
          fontSize: 14,
          fontWeight: "bold",
          borderBottom: `2px solid ${uploadStatus === "erro" ? "#ff0000" : uploadStatus === "sucesso" ? "#00ff00" : "#555"}`
        }}>
          {uploadStatus === "enviando" && `Enviando arquivo... [${porcentagemUpload}%]`}
          {uploadStatus === "sucesso" && "✅ Upload concluído com sucesso!"}
          {uploadStatus === "erro" && "❌ Falha no Upload! Verifique se o servidor backend está ligado."}
        </div>
      )}

      {/* INPUT DE PESQUISA */}
      {searchOpen && (
        <div style={{ padding: "10px 40px", display: "flex", justifyContent: "flex-end" }}>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Pesquisar..." style={{ background: "#161616", border: "1px solid #333", color: "#fff", padding: "8px 16px", width: "100%", maxWidth: "250px", borderRadius: "20px", outline: "none", fontSize: 14 }} />
        </div>
      )}

      {/* BANNER CARROSSEL */}
      {categoria === "inicio" && currentBanner && !search && !marcaFiltro && (
        <div style={{ ...styles.hero, backgroundImage: `url(${currentBanner.banner})` }}>
          <div style={styles.heroOverlay}></div>
          <div style={styles.heroContent}>
            <h1 style={{ fontSize: 42, margin: "0 0 10px 0", fontWeight: 800 }}>{currentBanner.title}</h1>
            {currentBanner.description && (
              <p style={{ color: "#aaa", fontSize: 15, lineHeight: "1.5", marginBottom: 25 }}>{currentBanner.description}</p>
            )}
            <button style={{ background: "#fff", color: "#000", border: "none", padding: "12px 30px", borderRadius: "6px", fontWeight: "bold", cursor: "pointer", fontSize: 15, marginTop: currentBanner.description ? 0 : 15 }} onClick={() => handleWatch(currentBanner)}>Assistir</button>
          </div>
        </div>
      )}

      {/* SEÇÃO DAS MARCAS */}
      {categoria === "inicio" && !search && (
        <div style={{ padding: "30px 40px 10px 40px", display: "flex", gap: 15, overflowX: "auto", scrollbarWidth: "none" }}>
          {marcas.map((m) => (
            <div 
              key={m.id} 
              className={`card-marca ${marcaFiltro === m.id ? "card-marca-active" : ""}`}
              onClick={() => setMarcaFiltro(marcaFiltro === m.id ? "" : m.id)}
            >
              <img src={m.logoUrl} alt={m.label} style={m.customScale ? m.customScale : {}} />
            </div>
          ))}
        </div>
      )}

      {marcaFiltro && (
        <div style={{ padding: "0 40px", marginTop: 20 }}>
          <span style={{ color: "#aaa", cursor: "pointer", fontSize: 14 }} onClick={() => setMarcaFiltro("")}>← Ver todo o catálogo</span>
        </div>
      )}

      {/* FILEIRAS DE CONTEÚDO */}
      {categoria === "inicio" && !marcaFiltro && chunksContinuar.map((grupo, i) => (
        <FileiraDeConteudo key={`cont-row-${i}`} titulo="Continuar Assistindo" grupo={grupo} prefix="cont" idx={i} onSelect={setSelectedContent} scrollRef={handleScrollRef} />
      ))}
      {(categoria === "inicio" || categoria === "filme") && chunksFilmes.map((grupo, i) => (
        <FileiraDeConteudo key={`filme-row-${i}`} titulo={marcaFiltro ? `Filmes de: ${marcaFiltro.toUpperCase()}` : "Filmes Populares"} grupo={grupo} prefix="filme" idx={i} onSelect={setSelectedContent} scrollRef={handleScrollRef} />
      ))}
      {(categoria === "inicio" || categoria === "serie") && chunksSeries.map((grupo, i) => (
        <FileiraDeConteudo key={`serie-row-${i}`} titulo={marcaFiltro ? `Séries de: ${marcaFiltro.toUpperCase()}` : "Séries do Momento"} grupo={grupo} prefix="serie" idx={i} onSelect={setSelectedContent} scrollRef={handleScrollRef} />
      ))}
      {(categoria === "inicio" || categoria === "canal") && !marcaFiltro && chunksCanais.map((grupo, i) => (
        <FileiraDeConteudo key={`canal-row-${i}`} titulo="Canais Ao Vivo" grupo={grupo} prefix="canal" idx={i} onSelect={setSelectedContent} scrollRef={handleScrollRef} />
      ))}

      {/* MODAL ESTILO NETFLIX */}
      {selectedContent && (
        <div style={styles.modalOverlay} onClick={() => { setSelectedContent(null); setVerEpisodios(false); }}>
          <div style={styles.modalCard} onClick={e => e.stopPropagation()}>
            <button onClick={() => { setSelectedContent(null); setVerEpisodios(false); }} style={{ position: "absolute", top: 15, right: 15, background: "rgba(0,0,0,0.7)", border: "none", color: "#fff", fontSize: 16, width: 36, height: 36, borderRadius: "50%", cursor: "pointer", zIndex: 10 }}>✕</button>
            
            <div style={{ position: "relative", height: "300px", backgroundImage: `url(${selectedContent.banner || selectedContent.thumbnail})`, backgroundSize: "cover", backgroundPosition: "center" }}>
              <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "linear-gradient(to top, #111622, transparent)" }}></div>
              <div style={{ position: "absolute", bottom: 20, left: 25, right: 25 }}>
                <h2 style={{ fontSize: 28, margin: "0 0 10px 0", fontWeight: 700, textShadow: "2px 2px 8px rgba(0,0,0,0.9)" }}>{selectedContent.title}</h2>
              </div>
            </div>

            <div style={styles.modalInfo}>
              {selectedContent.description && (
                <p style={{ color: "#aaa", fontSize: 14, lineHeight: "1.6", marginTop: 0, marginBottom: 20 }}>{selectedContent.description}</p>
              )}
              
              <div style={{ display: "flex", gap: 12, marginBottom: verEpisodios ? 25 : 10 }}>
                <button onClick={() => handleWatch(selectedContent)} style={{ background: "#ff0000", color: "#fff", border: "none", padding: "14px 28px", borderRadius: 6, fontWeight: "bold", cursor: "pointer", fontSize: 15, flex: 1, display: "flex", justifyContent: "center", alignItems: "center", boxShadow: "0 4px 10px rgba(255,0,0,0.3)" }}>
                  ▶ ASSISTIR AGORA
                </button>
                
                {selectedContent.type === "serie" && (
                  <button onClick={handleBotaoEpisodios} style={{ background: verEpisodios ? "#fff" : "rgba(255,255,255,0.1)", color: verEpisodios ? "#000" : "#fff", border: "1px solid rgba(255,255,255,0.2)", padding: "14px 28px", borderRadius: 6, fontWeight: "bold", cursor: "pointer", fontSize: 15, flex: 1, display: "flex", justifyContent: "center", alignItems: "center" }}>
                    {verEpisodios ? "✕ FECHAR EPISÓDIOS" : "🗂 VER EPISÓDIOS"}
                  </button>
                )}
              </div>

              {/* LISTA DE EPISÓDIOS */}
              {selectedContent.type === "serie" && verEpisodios && (
                <div style={{ marginTop: 20, borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: "bold" }}>Episódios</h3>
                    <select 
                      value={temporadaSelecionada} 
                      onChange={(e) => setTemporadaSelecionada(Number(e.target.value))}
                      style={{ background: "#1a2233", color: "#fff", border: "1px solid rgba(255,255,255,0.2)", padding: "6px 12px", borderRadius: 4, outline: "none", cursor: "pointer" }}
                    >
                      <option value={1}>Temporada 1</option>
                      <option value={2}>Temporada 2</option>
                      <option value={3}>Temporada 3</option>
                      <option value={4}>Temporada 4</option>
                    </select>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 15 }}>
                    {episodiosReais.length === 0 ? (
                      <div style={{ color: "#777", fontSize: 14, textAlign: "center", padding: "20px 0" }}>Nenhum episódio cadastrado para esta temporada ainda.</div>
                    ) : (
                      episodiosReais
                        .filter(ep => ep.temporada === temporadaSelecionada)
                        .map((ep) => (
                          <div 
                            key={`ep-item-${ep.id}`} 
                            className="item-episodio" 
                            onClick={() => dispararPlayer(`ep-${ep.id}`, `${selectedContent.title} - T${ep.temporada}:E${ep.numero} (${ep.title})`, ep.video_url || ep.url || ep.video)}
                            style={{ display: "flex", gap: 15, padding: 10, borderRadius: 6, cursor: "pointer", transition: "background 0.2s" }}
                          >
                            <div style={{ fontSize: 18, fontWeight: "bold", color: "#555", width: 25, display: "flex", alignItems: "center", justifyContent: "center" }}>
                              {ep.numero}
                            </div>
                            <img src={ep.thumbnail || selectedContent.thumbnail} style={{ width: 130, height: 75, objectFit: "cover", borderRadius: 4, background: "#222" }} alt="" />
                            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                              <div style={{ fontWeight: "bold", fontSize: 14, color: "#fff", marginBottom: 4 }}>{ep.title}</div>
                              {ep.description && (
                                <div style={{ fontSize: 12, color: "#999", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{ep.description}</div>
                              )}
                            </div>
                          </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PLAYER DE VÍDEO */}
      {playerOpen && (
        <div 
          ref={playerContainerRef} 
          style={{ ...styles.playerFullscreen, cursor: showControls ? "default" : "none" }}
          onMouseMove={resetControlsTimeout}
        >
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 1 }} onClick={togglePlay} />
          
          <video 
            ref={videoRef} 
            src={currentVideoUrl} 
            style={{ width: "100%", height: "100%", objectFit: "contain", background: "#000", position: "relative", zIndex: 0 }} 
            autoPlay 
            preload="metadata"
            playsInline
            onTimeUpdate={handleTimeUpdate} 
            onLoadedMetadata={handleLoadedMetadata} 
          />
          
          <div style={{ ...styles.videoOverlay, opacity: showControls ? 1 : 0, pointerEvents: showControls ? "auto" : "none", zIndex: 2 }} onClick={e => { if (e.target === e.currentTarget) togglePlay(); }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button onClick={() => { setPlayerOpen(false); carregarHistoricoAssistidos(); if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current); }} style={{ background: "none", border: "none", color: "#fff", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>← Voltar</button>
              <h3 style={{ margin: 0, fontWeight: 400, color: "#ccc", fontSize: 16 }}>{activeMediaTitle}</h3>
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 15, marginBottom: 15 }}>
                <span style={{ fontSize: 13 }}>{formatTime(currentTime)}</span>
                <input type="range" min="0" max={duration || 0} value={currentTime} onChange={e => { if (videoRef.current) videoRef.current.currentTime = parseFloat(e.target.value); }} style={{ flex: 1, accentColor: "#ff0000", height: 4, cursor: "pointer" }} />
                <span style={{ fontSize: 13 }}>{formatTime(duration)}</span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                  <button onClick={togglePlay} style={{ background: "none", border: "none", color: "#fff", fontSize: 22, cursor: "pointer" }}>{isPlaying ? "⏸" : "▶"}</button>
                  <button onClick={() => skipTime(-5)} style={{ background: "none", border: "none", color: "#fff", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center" }}>
                    <span style={{ marginRight: 4 }}>⟲</span> 5s
                  </button>
                  <button onClick={() => skipTime(5)} style={{ background: "none", border: "none", color: "#fff", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center" }}>
                    5s <span style={{ marginLeft: 4 }}>⟳</span>
                  </button>
                </div>

                <div style={{ display: "flex", gap: 20, alignItems: "center", position: "relative" }}>
                  <button onClick={() => setQualityMenuOpen(!qualityMenuOpen)} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", padding: "5px 10px", borderRadius: 4, cursor: "pointer", fontSize: 12, fontWeight: "bold" }}>{quality}</button>
                  {qualityMenuOpen && (
                    <div style={{ position: "absolute", bottom: 45, right: 40, background: "#141414", borderRadius: 6, padding: 5, border: "1px solid rgba(255,255,255,0.15)", display: "flex", flexDirection: "column", gap: 4 }}>
                      {["1080p", "720p", "4K"].map(q => (
                        <button key={q} onClick={() => { setQuality(q); setQualityMenuOpen(false); }} style={{ background: quality === q ? "rgba(255,255,255,0.15)" : "none", border: "none", color: "#fff", padding: "6px 16px", cursor: "pointer", borderRadius: 4, textAlign: "left", fontSize: 12 }}>{q}</button>
                      ))}
                    </div>
                  )}
                  <button onClick={toggleFullscreen} style={{ background: "none", border: "none", color: "#fff", fontSize: 18, cursor: "pointer" }}>⛶</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}