import axios from 'axios';
import { createClient } from '@supabase/supabase-js';

// Configurações das APIs
const TMDB_API_KEY = 'fb0743ba7fd5d9da170caa4a90643513';
const SUPABASE_URL = 'https://gkjoltodxwzvyaljcnam.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdram9sdG9keHd6dnlhbGpjbmFtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MTY2MTExMSwiZXhwIjoyMDk3MjM3MTExfQ.zBpnykRuYKa56LRWo6VdUJBrWgCMtMVWQ8OcFGhFQs8';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function rodar() {
  console.log('⏳ Puxando filmes do TMDB...');
  
  try {
    const res = await axios.get('https://api.themoviedb.org/3/movie/popular', {
      params: { 
        api_key: TMDB_API_KEY, 
        language: 'pt-BR', 
        page: 1 
      }
    });

    const filmes = res.data.results.map(m => ({
      title: m.title,
      thumbnail: m.poster_path ? 'https://image.tmdb.org/t/p/w500' + m.poster_path : 'https://via.placeholder.com/400x600?text=Sem+Capa',
      video_url: '', 
      type: 'filme'
    }));

    console.log(`🚀 Encontrados ${filmes.length} filmes. Injetando no Supabase...`);

    const { error } = await supabase.from('contents').insert(filmes);

    if (error) {
      console.error('❌ Erro ao inserir no Supabase:', error.message);
    } else {
      console.log('🏁 Concluído! Filmes adicionados com sucesso.');
    }

  } catch (err) {
    console.error('❌ Erro na requisição do TMDB:', err.message);
  }
}

rodar();