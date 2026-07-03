import { useEffect, useRef, useState, memo } from "react";
import supabase from "./supabaseClient";

const FileiraDeConteudo = memo(({ titulo, grupo, prefix, idx, onSelect, scrollRef }) => {
  if (!grupo || grupo.length === 0) return null;
  const rowKey = `${prefix}-${idx}`;

  return (
    <div style={{ position: "relative", padding: "0 40px", margin: "35px 0" }}>
      <h2 style={{ fontSize: 22, fontWeight: "700", marginBottom: 12, color: "#fff", paddingLeft: 5, letterSpacing: "-0.5px" }}>{titulo}</h2>
      
      <div style={{ position: "relative" }}>
        <button 
          style={{ position: "absolute", top: 0, bottom: 0, width: 45, background: "rgba(7,12,20,0.85)", border: "none", color: "#fff", fontSize: 32, cursor: "pointer", zIndex: 10, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(8px)", left: -40, borderTopRightRadius: 8, borderBottomRightRadius: 8, transition: "background 0.2s" }} 
          onClick={() => scrollRef(rowKey, "left")}
        >
          ‹
        </button>
        
        <div 
          ref={(el) => scrollRef(rowKey, "set", el)} 
          style={{ display: "flex", gap: 16, overflowX: "auto", padding: "10px 0", scrollbarWidth: "none" }}
        >
          {grupo.map((item) => (
            <div key={`${prefix}-${item?.id || item?.title}`} className="card-animado" style={{ minWidth: 165, maxWidth: 165, cursor: "pointer", transition: "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)" }} onClick={() => onSelect(item)}>
              <div style={{ width: "100%", height: 245, borderRadius: "10px", overflow: "hidden", boxShadow: "0 4px 20px rgba(0,0,0,0.4)" }}>
                <img src={item?.thumbnail || "https://via.placeholder.com/400x600?text=Sem+Capa"} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
              </div>
              <div style={{ fontSize: 13, marginTop: 9, fontWeight: "500", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#eee", paddingLeft: 2 }}>{item?.title}</div>
            </div>
          ))}
        </div>

        <button 
          style={{ position: "absolute", top: 0, bottom: 0, width: 45, background: "rgba(7,12,20,0.85)", border: "none", color: "#fff", fontSize: 32, cursor: "pointer", zIndex: 10, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(8px)", right: -40, borderTopLeftRadius: 8, borderBottomLeftRadius: 8, transition: "background 0.2s" }} 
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
  const [quality, setQuality] = useState("1080p Cinema Premium");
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

  const touchStartX = useRef(0);
  const touchStartY = useRef(0);

  const marcas = [
    { id: "netflix", logoUrl: "https://i1.wp.com/pngimg.com/uploads/netflix/netflix_PNG33.png", label: "NETFLIX" },
    { id: "disney", logoUrl: "https://toppng.com/uploads/thumbnail/walt-disney-logo-png-free-11662026407hnxmxjqzvc.png", label: "Disney" },
    { id: "max", logoUrl: "https://www.citypng.com/public/uploads/small/11663461912geievrnd6xkm6osvpg59z4tgrjdvrddplm0yaoavnu5r3ebpst32tcoqjqtcj3xt0gilfvmnekvqxo6iotaglmvqcvcaakcwr3rc.png", label: "max" },
    { id: "marvel", logoUrl: "https://cdn.phototourl.com/free/2026-07-03-657f2744-9cb3-41f4-9f0c-a33679de3745.png", label: "MARVEL" },
    { id: "paramount", logoUrl: "https://cdn.phototourl.com/free/2026-07-03-b7e5a94d-fad6-44eb-9703-1a137e890190.png", label: "PARAMOUNT", customScale: { maxWidth: "100%", maxHeight: "95%" } },
    { id: "universal", logoUrl: "https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/99b10265-2cee-496b-a680-4162f37ae360/dcn6ysl-53947cb3-b981-4ab6-ba01-caaa83923a48.png/v1/fill/w_1024,h_613,strp/universal_logo_white_by_jasonfrazier2_dcn6ysl-fullview.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7ImhlaWdodCI6Ijw9NjEzIiwicGF0aCI6IlwvZlwvOTliMTAyNjUtMmNlZS00OTZiLWE2ODAtNDE2MmYzN2FlMzYwXC9kY242eXNsLTUzOTQ3Y2IzLWE2ODAtY2FhYTgzOTIzYTQ4LnBuZyIsIndpZHRoIjoiPD0xMDI0In1dXSwiYXVkIjpbInVybjpzZXJ2aWNlOmltYWdlLm9wZXJhdGlvbnMiXX0._iCq1Gw_yvjYRRcj2N2YtqSjeIPhLckV99cgxEvf1hE", label: "UNIVERSAL", customScale: { maxWidth: "95%", maxHeight: "90%" } },
  ];

  // Força o carregamento e inicia de onde parou assim que a URL muda
  useEffect(() => {
    if (videoRef.current && currentVideoUrl) {
      videoRef.current.load();
      const savedTime = localStorage.getItem(`progress-${activeMediaId}`);
      if (savedTime) {
        videoRef.current.currentTime = parseFloat(savedTime);
      }
      videoRef.current.play().catch(() => {});
    }
  }, [currentVideoUrl, activeMediaId]);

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

    const ActionFilmes = Array.isArray(listaFilmes) 
      ? listaFilmes.map(f => ({ ...f, type: f.type || "filme" })) 
      : [];

    const ActionSeries = Array.isArray(listaSeries) 
      ? listaSeries.map(s => ({ ...s, type: "serie" })) 
      : [];

    setConteudos([...ActionFilmes, ...ActionSeries]);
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
      setTimeout(() => { setUploadStatus(""); setPorcentagemUpload(0); }, 5000);
    });

    xhr.addEventListener("error", () => {
      setUploadStatus("erro");
      setTimeout(() => { setUploadStatus(""); setPorcentagemUpload(0); }, 5000);
    });

    try {
      xhr.open("POST", "http://localhost:3001/upload");
      xhr.send(formData);
    } catch (err) {
      setUploadStatus("erro");
    }
    e.target.value = "";
  };

  const handleWatch = async (item) => {
    if (!item) return;

    const midiaId = (item.id || item.title).toString();

    if (item.type !== "serie" && (item.video_url || item.url || item.video)) {
      const savedTime = parseFloat(localStorage.getItem(`progress-${midiaId}`) || "0");
      dispararPlayer(midiaId, item.title || "Assistindo Agora", item.video_url || item.url || item.video, savedTime);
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
          const indexGrid = listaEps.findIndex(e => e.id === ultimoEpAssistido.id);
          if (indexGrid !== -1 && indexGrid + 1 < listaEps.length) {
            epParaDarPlay = listaEps[indexGrid + 1];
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
        const urlFinal = epParaDarPlay.video_url || epParaDarPlay.url || epParaDarPlay.video;
        const tituloCompleto = `${item.title} - T${epParaDarPlay.temporada}:E${epParaDarPlay.numero} (${epParaDarPlay.title})`;
        dispararPlayer(`ep-${epParaDarPlay.id}`, tituloCompleto, urlFinal, tempoSalvo);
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
    }, 400);
  };

  const resetControlsTimeout = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3500); 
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
    if (!document.fullscreenElement) playerContainerRef.current.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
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
      html, body { margin: 0; padding: 0; background: #060913 !important; overflow-x: hidden; scrollbar-width: none; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
      div::-webkit-scrollbar { display: none !important; }
      .card-animado:hover { transform: scale(1.06) !important; filter: brightness(1.1); z-index: 5; }
      
      .card-marca {
        flex: 1;
        min-width: 140px;
        height: 85px;
        background: rgba(255, 255, 255, 0.02);
        border: 1px solid rgba(255, 255, 255, 0.05);
        border-radius: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 12px;
        box-sizing: border-box;
        transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .card-marca img {
        max-width: 85%;
        max-height: 70%;
        object-fit: contain;
        filter: brightness(0.8) grayscale(0.3);
        transition: all 0.3s ease;
      }
      .card-marca:hover {
        transform: translateY(-4px);
        background: rgba(255, 255, 255, 0.07);
        border-color: rgba(255, 255, 255, 0.2);
        box-shadow: 0 8px 24px rgba(0,0,0,0.4);
      }
      .card-marca:hover img {
        filter: brightness(1) grayscale(0);
      }
      .card-marca-active {
        background: rgba(255, 255, 255, 0.1) !important;
        border-color: #ff0055 !important;
        box-shadow: 0 0 20px rgba(255, 0, 85, 0.2);
      }
      .card-marca-active img {
        filter: brightness(1) grayscale(0) !important;
      }
      .item-episodio:hover {
        background: rgba(255,255,255,0.06);
      }
      
      .player-slider {
        -webkit-appearance: none;
        width: 100%;
        height: 6px;
        background: rgba(255, 255, 255, 0.2);
        border-radius: 4px;
        outline: none;
        transition: all 0.2s ease;
      }
      .player-slider:hover {
        height: 8px;
        background: rgba(255, 255, 255, 0.3);
      }
      .player-slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #ff0055;
        cursor: pointer;
        box-shadow: 0 0 10px rgba(255,0,85,0.5);
        transition: transform 0.1s ease;
      }
      .player-slider::-webkit-slider-thumb:hover {
        transform: scale(1.25);
      }
      
      .btn-controle-premium {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.05);
        color: #fff;
        border-radius: 50%;
        width: 48px;
        height: 48px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.2s ease;
        backdrop-filter: blur(10px);
      }
      .btn-controle-premium:hover {
        background: rgba(255, 255, 255, 0.2);
        transform: scale(1.08);
        border-color: rgba(255,255,255,0.2);
      }
    `,
    page: { background: "#060913", color: "#ffffff", minHeight: "100vh" },
    nav: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 40px", background: "rgba(6,9,19,0.94)", position: "sticky", top: 0, zIndex: 100, borderBottom: "1px solid rgba(255,255,255,0.04)", backdropFilter: "blur(12px)" },
    logo: { fontSize: 26, fontWeight: "900", cursor: "pointer", letterSpacing: "1px" },
    menuPill: { display: "flex", background: "rgba(255,255,255,0.04)", padding: "5px 14px", borderRadius: "30px", gap: 6, border: "1px solid rgba(255,255,255,0.03)" },
    navLink: { color: "#9aa0a6", cursor: "pointer", fontSize: 14, fontWeight: "500", padding: "8px 18px", borderRadius: "20px", transition: "all 0.2s" },
    navLinkActive: { color: "#ffffff", background: "rgba(255,255,255,0.12)", fontWeight: "600" },
    uploadBtn: { background: "#ff0055", border: "none", color: "#fff", padding: "8px 18px", borderRadius: "20px", cursor: "pointer", fontWeight: "bold" },
    hero: { position: "relative", height: "60vh", display: "flex", alignItems: "flex-end", padding: "0 40px 50px 40px", backgroundSize: "cover", backgroundPosition: "center", transition: "background-image 0.8s ease-in-out" },
    heroOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "linear-gradient(to top, #060913, transparent 75%), linear-gradient(to right, rgba(6,9,19,0.85), transparent 60%)" },
    heroContent: { position: "relative", zIndex: 2, maxWidth: 650 },
    
    modalOverlay: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(3,5,10,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2000, overflowY: "auto", padding: "20px", backdropFilter: "blur(15px)" },
    modalCard: { width: "100%", maxWidth: 840, background: "#0f1322", position: "relative", borderRadius: "20px", overflow: "hidden", boxShadow: "0 25px 50px rgba(0,0,0,0.6)", display: "flex", flexDirection: "row", flexWrap: "wrap", border: "1px solid rgba(255,255,255,0.05)" },

    playerFullscreen: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "#000", zIndex: 9999, display: "flex", flexDirection: "column", fontFamily: "inherit" },
    videoOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "linear-gradient(to top, rgba(3,5,10,0.7) 0%, transparent 20%, transparent 80%, rgba(3,5,10,0.6) 100%)", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "35px 40px", transition: "opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1)" },
  };

  return (
    <div style={styles.page}>
      <style>{styles.globalCss}</style>
      
      {/* HEADER */}
      <div style={styles.nav}>
        <div style={styles.logo} onClick={() => { setCategoria("inicio"); setMarcaFiltro(""); }}>VISION<span style={{ color: "#ff0055" }}>TV</span></div>
        <div style={styles.menuPill}>
          {["inicio", "filme", "serie", "canal"].map(cat => (
            <div key={cat} onClick={() => { setCategoria(cat); setMarcaFiltro(""); }} style={{ ...styles.navLink, ...(categoria === cat ? styles.navLinkActive : {}) }}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 15, alignItems: "center" }}>
          <button onClick={() => setSearchOpen(!searchOpen)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          </button>
          <input type="file" ref={fileInputRef} style={{ display: "none" }} onChange={handleUploadFile} />
          {exibirUpload && <button onClick={() => fileInputRef.current.click()} style={styles.uploadBtn}>UPLOAD</button>}
        </div>
      </div>

      {/* STATUS DO UPLOAD */}
      {uploadStatus && (
        <div style={{ 
          padding: "14px 40px", 
          background: uploadStatus === "erro" ? "#310c11" : uploadStatus === "sucesso" ? "#0b2e17" : "#131722", 
          color: uploadStatus === "erro" ? "#ff7878" : uploadStatus === "sucesso" ? "#6fe89d" : "#fff", 
          fontSize: 14,
          fontWeight: "600",
          borderBottom: `2px solid ${uploadStatus === "erro" ? "#ff0055" : uploadStatus === "sucesso" ? "#00ff66" : "#444"}`
        }}>
          {uploadStatus === "enviando" && `Enviando arquivo de mídia... [${porcentagemUpload}%]`}
          {uploadStatus === "sucesso" && "✅ Upload concluído com sucesso!"}
          {uploadStatus === "erro" && "❌ Falha no Upload! Verifique a conexão com o backend."}
        </div>
      )}

      {/* INPUT DE PESQUISA */}
      {searchOpen && (
        <div style={{ padding: "12px 40px", display: "flex", justifyContent: "flex-end", background: "rgba(255,255,255,0.01)" }}>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Títulos, diretores, gêneros..." style={{ background: "#111524", border: "1px solid rgba(255,255,255,0.08)", color: "#fff", padding: "10px 20px", width: "100%", maxWidth: "280px", borderRadius: "20px", outline: "none", fontSize: 14, boxShadow: "inset 0 2px 4px rgba(0,0,0,0.5)" }} />
        </div>
      )}

      {/* BANNER CARROSSEL */}
      {categoria === "inicio" && currentBanner && !search && !marcaFiltro && (
        <div style={{ ...styles.hero, backgroundImage: `url(${currentBanner.banner})` }}>
          <div style={styles.heroOverlay}></div>
          <div style={styles.heroContent}>
            <h1 style={{ fontSize: 46, margin: "0 0 12px 0", fontWeight: 800, letterSpacing: "-1px", lineHeight: "1.1" }}>{currentBanner.title}</h1>
            {currentBanner.description && (
              <p style={{ color: "#b3b9c1", fontSize: 15, lineHeight: "1.6", marginBottom: 28, textShadow: "1px 1px 2px rgba(0,0,0,0.6)" }}>{currentBanner.description}</p>
            )}
            <button style={{ background: "#fff", color: "#000", border: "none", padding: "14px 36px", borderRadius: "8px", fontWeight: "700", cursor: "pointer", fontSize: 15, transition: "transform 0.2s", boxShadow: "0 4px 15px rgba(255,255,255,0.2)" }} onClick={() => handleWatch(currentBanner)}>Assistir</button>
          </div>
        </div>
      )}

      {/* SEÇÃO DAS MARCAS */}
      {categoria === "inicio" && !search && (
        <div style={{ padding: "35px 40px 10px 40px", display: "flex", gap: 16, overflowX: "auto", scrollbarWidth: "none" }}>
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
        <div style={{ padding: "0 40px", marginTop: 25 }}>
          <span style={{ color: "#ff0055", cursor: "pointer", fontSize: 14, fontWeight: "600" }} onClick={() => setMarcaFiltro("")}>← Voltar para o início</span>
        </div>
      )}

      {/* FILEIRAS DE CONTEÚDO CORRIGIDAS */}
      {categoria === "inicio" && !marcaFiltro && chunksContinuar.map((grupo, i) => (
        <FileiraDeConteudo key={`cont-row-${i}`} titulo="Continuar Assistindo" grupo={grupo} prefix="cont" idx={i} onSelect={setSelectedContent} scrollRef={handleScrollRef} />
      ))}
      {(categoria === "inicio" || categoria === "filme") && chunksFilmes.map((grupo, i) => (
        <FileiraDeConteudo key={`filme-row-${i}`} titulo={marcaFiltro ? `Filmes de: ${marcaFiltro.toUpperCase()}` : "Filmes em Destaque"} grupo={grupo} prefix="filme" idx={i} onSelect={setSelectedContent} scrollRef={handleScrollRef} />
      ))}
      {(categoria === "inicio" || categoria === "serie") && chunksSeries.map((grupo, i) => (
        <FileiraDeConteudo key={`serie-row-${i}`} titulo={marcaFiltro ? `Séries de: ${marcaFiltro.toUpperCase()}` : "Séries Recomendadas"} grupo={grupo} prefix="serie" idx={i} onSelect={setSelectedContent} scrollRef={handleScrollRef} />
      ))}
      {(categoria === "inicio" || categoria === "canal") && !marcaFiltro && chunksCanais.map((grupo, i) => (
        <FileiraDeConteudo key={`canal-row-${i}`} titulo="Canais Digitais Ao Vivo" grupo={grupo} prefix="canal" idx={i} onSelect={setSelectedContent} scrollRef={handleScrollRef} />
      ))}

      {/* MODAL DO CONTEÚDO */}
      {selectedContent && (
        <div style={styles.modalOverlay} onClick={() => { setSelectedContent(null); setVerEpisodios(false); }}>
          <div style={styles.modalCard} onClick={e => e.stopPropagation()}>
            <button onClick={() => { setSelectedContent(null); setVerEpisodios(false); }} style={{ position: "absolute", top: 15, right: 15, background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", fontSize: 14, width: 36, height: 36, borderRadius: "50%", cursor: "pointer", zIndex: 100, backdropFilter: "blur(5px)" }}>✕</button>
            
            <div style={{ flex: "1 1 290px", maxWidth: "330px", height: "480px", background: "#000" }}>
              <img src={selectedContent.thumbnail || "https://via.placeholder.com/400x600?text=Sem+Capa"} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
            </div>

            <div style={{ flex: "1 1 380px", padding: "35px", display: "flex", flexDirection: "column", justifyContent: "flex-start", minHeight: "480px", boxSizing: "border-box" }}>
              <h2 style={{ fontSize: 34, margin: "0 0 15px 0", fontWeight: 800, color: "#fff", letterSpacing: "-1px" }}>{selectedContent.title}</h2>
              
              {selectedContent.description && (
                <p style={{ color: "#9ca5b4", fontSize: 14, lineHeight: "1.6", marginTop: 0, marginBottom: 28 }}>{selectedContent.description}</p>
              )}
              
              <div style={{ display: "flex", gap: 14, marginBottom: 20, width: "100%" }}>
                <button onClick={() => handleWatch(selectedContent)} style={{ background: "#ff0055", color: "#fff", border: "none", padding: "15px 26px", borderRadius: 8, fontWeight: "700", cursor: "pointer", fontSize: 14, flex: 1, display: "flex", justifyContent: "center", alignItems: "center", boxShadow: "0 6px 20px rgba(255,0,85,0.35)", transition: "transform 0.2s" }}>
                  ▶ ASSISTIR AGORA
                </button>
                
                {selectedContent.type === "serie" && (
                  <button onClick={handleBotaoEpisodios} style={{ background: verEpisodios ? "#fff" : "rgba(255,255,255,0.06)", color: verEpisodios ? "#000" : "#fff", border: "1px solid rgba(255,255,255,0.1)", padding: "15px 26px", borderRadius: 8, fontWeight: "700", cursor: "pointer", fontSize: 14, flex: 1, display: "flex", justifyContent: "center", alignItems: "center" }}>
                    {verEpisodios ? "✕ FECHAR LISTA" : "🗂 EPISÓDIOS"}
                  </button>
                )}
              </div>

              {/* LISTA EXPANSÍVEL DE EPISÓDIOS */}
              {selectedContent.type === "serie" && verEpisodios && (
                <div style={{ marginTop: 10, borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 18, width: "100%", maxHeight: "230px", overflowY: "auto" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 15 }}>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: "700", color: "#b3b9c1" }}>Episódios</h3>
                    <select 
                      value={temporadaSelecionada} 
                      onChange={(e) => setTemporadaSelecionada(Number(e.target.value))}
                      style={{ background: "#161b2e", color: "#fff", border: "1px solid rgba(255,255,255,0.15)", padding: "5px 12px", borderRadius: 6, outline: "none", cursor: "pointer", fontSize: 13, fontWeight: "600" }}
                    >
                      <option value={1}>Temporada 1</option>
                      <option value={2}>Temporada 2</option>
                      <option value={3}>Temporada 3</option>
                      <option value={4}>Temporada 4</option>
                    </select>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {episodiosReais.length === 0 ? (
                      <div style={{ color: "#5d6470", fontSize: 13, textAlign: "center", padding: "15px 0" }}>Nenhum episódio cadastrado.</div>
                    ) : (
                      episodiosReais
                        .filter(ep => ep.temporada === temporadaSelecionada)
                        .map((ep) => (
                          <div 
                            key={`ep-item-${ep.id}`} 
                            className="item-episodio" 
                            onClick={() => {
                              const epUrl = ep.video_url || ep.url || ep.video;
                              const epTitulo = `${selectedContent.title} - T${ep.temporada}:E${ep.numero} (${ep.title})`;
                              const progressoEp = parseFloat(localStorage.getItem(`progress-ep-${ep.id}`) || "0");
                              dispararPlayer(`ep-${ep.id}`, epTitulo, epUrl, progressoEp);
                            }}
                            style={{ display: "flex", gap: 12, padding: "8px 10px", borderRadius: 8, cursor: "pointer", transition: "all 0.2s", alignItems: "center", background: "rgba(255,255,255,0.02)" }}
                          >
                            <div style={{ fontSize: 13, fontWeight: "700", color: "#ff0055", width: 22, textAlign: "center" }}>{ep.numero}</div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: "600", fontSize: 13, color: "#fff" }}>{ep.title}</div>
                              {ep.description && <div style={{ fontSize: 11, color: "#798291", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 2 }}>{ep.description}</div>}
                            </div>
                            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>▶</div>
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

      {/* PLAYER DE VÍDEO CINEMATOGRÁFICO */}
      {playerOpen && (
        <div 
          ref={playerContainerRef} 
          style={{ 
            ...styles.playerFullscreen, 
            cursor: showControls ? "default" : "none",
            userSelect: "none",
            touchAction: "none"
          }}
          onMouseMove={resetControlsTimeout}
          onClick={resetControlsTimeout}
        >
          <div 
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 1 }} 
            onClick={(e) => {
              if (e.nativeEvent.detail > 0) {
                togglePlay();
              }
            }}
            onTouchStart={(e) => {
              resetControlsTimeout();
              touchStartX.current = e.touches[0].clientX;
              touchStartY.current = e.touches[0].clientY;
            }}
            onTouchMove={(e) => {
              resetControlsTimeout();
              if (e.cancelable) e.preventDefault();
            }}
            onTouchEnd={(e) => {
              resetControlsTimeout();
              const touchEndX = e.changedTouches[0].clientX;
              const touchEndY = e.changedTouches[0].clientY;
              
              const diffX = touchEndX - touchStartX.current;
              const diffY = Math.abs(touchEndY - touchStartY.current);

              if (Math.abs(diffX) > 50 && diffY < 40) {
                if (diffX > 0) skipTime(10);
                else skipTime(-10);
              } else {
                togglePlay();
              }
            }}
          />
          
          <video 
            ref={videoRef} 
            src={currentVideoUrl} 
            style={{ width: "100%", height: "100%", objectFit: "contain", background: "#000", position: "relative", zIndex: 0 }} 
            autoPlay 
            preload="auto"
            playsInline
            controlsList="nodownload"
            onTimeUpdate={handleTimeUpdate} 
            onLoadedMetadata={handleLoadedMetadata} 
            onClick={(e) => { e.stopPropagation(); togglePlay(); }}
          />
          
          {/* INTERFACE DE CONTROLES */}
          <div style={{ ...styles.videoOverlay, opacity: showControls ? 1 : 0, pointerEvents: showControls ? "auto" : "none", zIndex: 2 }} onClick={e => { if (e.target === e.currentTarget) togglePlay(); }}>
            
            {/* Barra Topo */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button 
                onClick={() => { setPlayerOpen(false); carregarHistoricoAssistidos(); if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current); }} 
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.04)", color: "#fff", padding: "10px 22px", borderRadius: "30px", fontSize: 14, fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, backdropFilter: "blur(12px)", transition: "all 0.2s" }}
              >
                ✕ Fechar
              </button>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <h3 style={{ margin: 0, fontWeight: "600", color: "#fff", fontSize: 17, letterSpacing: "-0.3px", textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>{activeMediaTitle}</h3>
                <span style={{ fontSize: 11, color: "#ff0055", fontWeight: "800", letterSpacing: "1px", background: "rgba(255, 0, 85, 0.12)", padding: "3px 10px", borderRadius: "5px", border: "1px solid rgba(255, 0, 85, 0.25)" }}>{quality}</span>
              </div>
              <div style={{ width: 90 }}></div>
            </div>

            {/* Painel Inferior de Cinema */}
            <div style={{ background: "rgba(6, 9, 19, 0.65)", border: "1px solid rgba(255,255,255,0.04)", padding: "25px 30px", borderRadius: "24px", backdropFilter: "blur(25px)", boxShadow: "0 30px 60px rgba(0,0,0,0.9)", display: "flex", flexDirection: "column", gap: 20 }}>
              
              {/* Linha do Tempo */}
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <span style={{ fontSize: 13, color: "#c1c6d0", fontWeight: "600", minWidth: 40 }}>{formatTime(currentTime)}</span>
                <input 
                  type="range" 
                  min="0" 
                  className="player-slider"
                  max={duration || 0} 
                  value={currentTime} 
                  onChange={(e) => { if (videoRef.current) videoRef.current.currentTime = Number(e.target.value); resetControlsTimeout(); }}
                  style={{ flex: 1, cursor: "pointer" }}
                />
                <span style={{ fontSize: 13, color: "#c1c6d0", fontWeight: "600", minWidth: 40, textAlign: "right" }}>{formatTime(duration)}</span>
              </div>

              {/* Botões de Ação */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                
                {/* Lado Esquerdo: Resoluções */}
                <div style={{ display: "flex", gap: 15, position: "relative" }}>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setQualityMenuOpen(!qualityMenuOpen); }} 
                    style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.05)", color: "#fff", padding: "10px 18px", borderRadius: "10px", cursor: "pointer", fontSize: 13, fontWeight: "700", display: "flex", alignItems: "center", gap: 6 }}
                  >
                    🎬 Resolução
                  </button>
                  {qualityMenuOpen && (
                    <div style={{ position: "absolute", bottom: "125%", left: 0, background: "#0a0e1a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: "6px", display: "flex", flexDirection: "column", minWidth: 170, boxShadow: "0 10px 30px rgba(0,0,0,0.5)", zIndex: 10 }}>
                      {[
                        { label: "1080p Cinema Premium", q: "1080p" },
                        { label: "720p HD Balanceado", q: "720p" }
                      ].map((item) => (
                        <button 
                          key={item.q} 
                          onClick={(e) => { e.stopPropagation(); setQuality(item.label); setQualityMenuOpen(false); resetControlsTimeout(); }} 
                          style={{ background: "none", border: "none", color: quality === item.label ? "#ff0055" : "#fff", padding: "10px 14px", cursor: "pointer", textAlign: "left", fontSize: 13, fontWeight: quality === item.label ? "700" : "500", borderRadius: 8, transition: "background 0.2s" }}
                          className="item-episodio"
                        >
                          {item.label} {quality === item.label ? "✓" : ""}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Centro: Controles Principais */}
                <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                  <button onClick={(e) => { e.stopPropagation(); skipTime(-10); }} className="btn-controle-premium" title="Voltar 10s">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>
                  </button>
                  
                  <button onClick={(e) => { e.stopPropagation(); togglePlay(); }} className="btn-controle-premium" style={{ width: 60, height: 60, background: "#fff", color: "#000" }} title={isPlaying ? "Pausar" : "Reproduzir"}>
                    {isPlaying ? (
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>
                    ) : (
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" style={{ transform: "translateX(2px)" }}><path d="M8 5v14l11-7z"></path></svg>
                    )}
                  </button>
                  
                  <button onClick={(e) => { e.stopPropagation(); skipTime(10); }} className="btn-controle-premium" title="Avançar 10s">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 12a9 9 0 1 1-9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path></svg>
                  </button>
                </div>

                {/* Lado Direito: Fullscreen */}
                <div style={{ display: "flex", alignItems: "center" }}>
                  <button onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }} className="btn-controle-premium" style={{ width: 42, height: 42 }} title="Tela Cheia">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg>
                  </button>
                </div>

              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}