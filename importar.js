import axios from 'axios';
import { createClient } from '@supabase/supabase-js';

const TMDB_API_KEY = 'fb0743ba7fd5d9da170caa4a90643513';
const SUPABASE_URL = 'https://gkjoltodxwzvyaljcnam.supabase.co'.replace(/\/$/, "");
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdram9sdG9keHd6dnlhbGpjbmFtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MTY2MTExMSwiZXhwIjoyMDk3MjM3MTExfQ.zBpnykRuYKa56LRWo6VdUJBrWgCMtMVWQ8OcFGhFQs8';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const quebrarEmLotes = (lista, tamanhoDoLote) => {
  const lotes = [];
  for (let i = 0; i < lista.length; i += tamanhoDoLote) {
    lotes.push(lista.slice(i, i + tamanhoDoLote));
  }
  return lotes;
};

async function rodar() {
  console.log('⚡ Iniciando o Importador com Filtros de Segurança Ativados...');
  
  try {
    console.log('🔍 Baixando lista de filmes já existentes no banco...');
    const { data: filmesExistentes, error: erroBusca } = await supabase
      .from('contents')
      .select('title');

    if (erroBusca) throw new Error(erroBusca.message);
    
    const cacheTitulosNoBanco = new Set(filmesExistentes.map(f => f.title.toLowerCase().trim()));
    console.log(`💡 Seu banco já possui ${cacheTitulosNoBanco.size} filmes cadastrados.`);

    let listaTemporariaTMDB = [];
    const maxPaginas = 100; 

    console.log(`⏳ Coletando dados filtrados do TMDB...`);

    const idiomasBloqueados = ['ja', 'zh', 'ko', 'cn'];
    const palavrasBloqueadas = ['porno', 'erótico', 'erotica', 'sexy', 'adulto', 'série', 'temporada', 'episódio'];

    for (let pagina = 1; pagina <= maxPaginas; pagina++) {
      try {
        const res = await axios.get('https://api.themoviedb.org/3/discover/movie', {
          params: {
            api_key: TMDB_API_KEY,
            language: 'pt-BR',
            sort_by: 'popularity.desc',
            include_adult: false, 
            page: pagina
          }
        });

        if (!res.data.results || res.data.results.length === 0) break;

        res.data.results.forEach(m => {
          const tituloFormatado = m.title.trim();
          const idiomaOriginal = m.original_language;
          const descricao = (m.overview || '').toLowerCase();
          const tituloMinusculo = tituloFormatado.toLowerCase();

          if (idiomasBloqueados.includes(idiomaOriginal)) return; 

          const contemPalavraBloqueada = palavrasBloqueadas.some(palavra => 
            descricao.includes(palavra) || tituloMinusculo.includes(palavra)
          );
          if (contemPalavraBloqueada) return;

          if (!cacheTitulosNoBanco.has(tituloMinusculo)) {
            listaTemporariaTMDB.push({
              title: tituloFormatado,
              description: m.overview || 'Sem descrição disponível.',
              url: '',
              type: 'filme',
              thumbnail: m.poster_path ? 'https://image.tmdb.org/t/p/w500' + m.poster_path : 'https://via.placeholder.com/400x600?text=Sem+Capa'
            });
            cacheTitulosNoBanco.add(tituloMinusculo);
          }
        });

      } catch (errPage) {
        console.error(`⚠️ Erro ao ler a página ${pagina}:`, errPage.message);
        continue;
      }
    }

    console.log(`\n🎉 Coleta concluída! Encontrados ${listaTemporariaTMDB.length} novos filmes limpos.`);

    if (listaTemporariaTMDB.length === 0) {
      console.log('🏁 Nenhum filme novo para adicionar no momento.');
      return;
    }

    const lotesParaEnvio = quebrarEmLotes(listaTemporariaTMDB, 100);
    let contadorInseridos = 0;

    for (let i = 0; i < lotesParaEnvio.length; i++) {
      console.log(`🚀 Injetando lote ${i + 1}/${lotesParaEnvio.length}...`);
      
      const { error: erroInsercao } = await supabase
        .from('contents')
        .insert(lotesParaEnvio[i]);

      if (erroInsercao) {
        console.error(`❌ Erro no lote ${i + 1}:`, erroInsercao.message);
      } else {
        contadorInseridos += lotesParaEnvio[i].length;
      }
    }

    console.log(`\n🏁 Fim da execução! Sucesso ao injetar +${contadorInseridos} filmes filtrados no seu banco.`);

  } catch (err) {
    console.error('❌ Erro crítico no processo:', err.message);
  }
}

rodar();