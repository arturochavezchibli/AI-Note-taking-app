/* ========================= DATOS EMBEBIDOS ========================= */
// Versión standalone - sin libro pre-cargado. El usuario sube sus propios .txt de Bookplayer.

/* ========================= DICCIONARIOS DE CORRECCIÓN ========================= */
// Correcciones de nombres propios / términos mal transcritos por dictado.
// Estas claves son tan específicas que solo afectan a este libro; no rompen otros textos.
const TOKEN_FIXES = {
  'gleickvich':'Gleiwitz','glovonich':'Heydrich','klaudich':'Brauchitsch','braudicht':'Brauchitsch',
  'heidrichtz':'Heydrich','heidritch':'Heydrich','plonia':'Polonia','poloni':'Polonia',
  'panfers':'panzers','panfzers':'panzers','panzferw':'panzer','mannehein':'Mannerheim',
  'gambelin':'Gamelin','ghamhelin':'Gamelin','calinezcu':'Călinescu','carcovia':'Cracovia',
  'barviera':'Baviera','hambguro':'Hamburgo','vonz':'von','friech':'Fritsch','friench':'Fritz',
  'frankz':'Frank','hanz':'Hans','timonchenkov':'Timoshenko','volkov':'Wolkoff',
  'noriguea':'Noruega','noriega':'Noruega','runania':'Rumania','gowebels':'Goebbels',
  'blietzkrieg':'Blitzkrieg','elejandria':'Alejandría','ciufad':'ciudad','alómanos':'Alemania',
  'aldania':'Albania','dunkerquenes':'Dunkerque','dunqerke':'Dunkerque','luftwdaffe':'Luftwaffe',
  'luftwafee':'Luftwaffe','auchwitz':'Auschwitz','wermacht':'Wehrmacht','lethonia':'Letonia',
  'luthonia':'Lituania','lithuonia':'Lituania','mesarabia':'Besarabia','mayinov':'Maginot',
  'mayinob':'Maginot','donitch':'Dönitz','kissling':'Quisling','kizliing':'Quisling',
  'prian':'Prien','gunther':'Günther','rufugisn':'refugian','windstorm':'Winston',
  'lockian':'Lothian','klunk':'Glücks','landorrf':'Langsdorff','kragspee':'Graf Spee',
  'limbiergie':'Lindbergh','oslov':'Oslo','zhar':'Sarre','galifax':'Halifax',
  'descorcentado':'desconcertado','hracias':'gracias','aconsejabel':'aconsejable',
  'acendido':'ascendido','aunqu':'aunque','aseinado':'asesinado','asaltand':'asaltando',
  'rosevelt':'Roosevelt','rossevelt':'Roosevelt','goring':'Göring','goering':'Göring',
  'gaul':'Gaulle','thervoven':'Terboven','agardenas':'a Ardenas','marsal':'Marshall',
  'miercoles':'miércoles','sabado':'sábado',
  'polonia':'Polonia','alemania':'Alemania','rusia':'Rusia','hitler':'Hitler','luftwaffe':'Luftwaffe',
  'noruega':'Noruega','mayaguana':'Mayaguana','churchill':'Churchill','dunkerque':'Dunkerque',
  'guerr':'guerra','fallbase':'Fall Weiss'
};
const PHRASE_FIXES = [
  ['yan oplental', 'Jan Opletal'],
  ['asiésanos por los mazos', 'asesinado por los nazis'],
  ['estalss unidos', 'Estados Unidos']
];

const WEEKDAYS_ES = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const MONTHS_ES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MONTH_PREFIXES = {ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,oct:10,nov:11,dic:12};
const NUMBER_WORDS = {primero:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,
  once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,
  veinte:20,veintiuno:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,
  veintisiete:27,veintiocho:28,veintinueve:29,treinta:30};
const WEEKDAY_SET = new Set(['lunes','martes','miercoles','jueves','viernes','sabado','domingo']);
const WEEKDAY_INDEX = {domingo:0,lunes:1,martes:2,miercoles:3,jueves:4,viernes:5,sabado:6};

/* ========================= UTILIDADES ========================= */
function foldAccents(s){ return s.normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
function escapeRegex(s){ return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
function addDays(date, n){ const d = new Date(date.getTime()); d.setDate(d.getDate()+n); return d; }

function applyCorrections(text){
  let out = text;
  for(const [phrase, repl] of PHRASE_FIXES){
    out = out.replace(new RegExp(escapeRegex(phrase),'gi'), repl);
  }
  for(const key in TOKEN_FIXES){
    out = out.replace(new RegExp('\\b'+escapeRegex(key)+'\\b','gi'), TOKEN_FIXES[key]);
  }
  out = out.replace(/(\d)'?de\b/gi, '$1 de');
  out = out.replace(/\s+/g,' ').trim();
  out = out.replace(/\s+([;:,.])/g, '$1');
  if(out.length) out = out.charAt(0).toUpperCase() + out.slice(1);
  return out;
}

/* ========================= DETECCIÓN Y RESOLUCIÓN DE FECHAS ========================= */
function isDateNote(note){
  const tokens = note.split(/\s+/).filter(Boolean);
  if(tokens.length === 0 || tokens.length > 10) return false;
  let hasMonth=false, hasWeekday=false, hasDayLike=false, hasYear=false, unaccounted=0;
  for(const t of tokens){
    const norm = foldAccents(t.toLowerCase()).replace(/[^a-z]/g,'');
    const d = t.match(/\d+/);
    const isWeekday = WEEKDAY_SET.has(norm);
    const isMonth = !isWeekday && ((norm === 'nombre') || (MONTH_PREFIXES[norm.slice(0,3)] !== undefined));
    const isDe = (norm === 'de' || norm === 'del');
    const isDayDigit = !!(d && (d[0].length === 1 || d[0].length === 2));
    const isYearDigit = !!(d && d[0].length === 4);
    const isDayWord = NUMBER_WORDS[norm] !== undefined;
    if(isWeekday) hasWeekday = true;
    if(isMonth) hasMonth = true;
    if(isDayDigit || isDayWord) hasDayLike = true;
    if(isYearDigit) hasYear = true;
    const accounted = isWeekday || isMonth || isDe || isDayDigit || isYearDigit || isDayWord;
    if(!accounted) unaccounted++;
  }
  const signals = [hasWeekday, hasMonth, hasDayLike, hasYear].filter(Boolean).length;
  return signals >= 2 && unaccounted <= 2;
}

function resolveDate(note, lastValidDate){
  const tokens = note.split(/\s+/).filter(Boolean);
  function digitRun(tok){ const m = tok.match(/\d+/); return m ? m[0] : null; }

  let yearTok = tokens.find(t => { const d = digitRun(t); return d && d.length === 4; });
  let yearExplicit = yearTok ? parseInt(digitRun(yearTok),10) : null;

  let dayTok = tokens.find(t => { const d = digitRun(t); return d && d.length <= 2 && t !== yearTok; });
  let dayExplicit = dayTok ? parseInt(digitRun(dayTok),10) : null;
  if(dayExplicit === null){
    for(const t of tokens){
      const norm = foldAccents(t.toLowerCase()).replace(/[^a-z]/g,'');
      if(NUMBER_WORDS[norm] !== undefined){ dayExplicit = NUMBER_WORDS[norm]; break; }
    }
  }

  let monthExplicit = null;
  for(const t of tokens){
    const norm = foldAccents(t.toLowerCase()).replace(/[^a-z]/g,'');
    if(WEEKDAY_INDEX[norm] !== undefined) continue;
    if(norm === 'nombre'){ monthExplicit = 11; break; }
    const pre = norm.slice(0,3);
    if(MONTH_PREFIXES[pre] !== undefined){ monthExplicit = MONTH_PREFIXES[pre]; break; }
  }

  let weekdayExplicit = null;
  for(const t of tokens){
    const norm = foldAccents(t.toLowerCase()).replace(/[^a-z]/g,'');
    if(WEEKDAY_INDEX[norm] !== undefined){ weekdayExplicit = WEEKDAY_INDEX[norm]; break; }
  }

  function makeLabel(d){
    return WEEKDAYS_ES[d.getDay()] + ', ' + d.getDate() + ' de ' + MONTHS_ES[d.getMonth()] + ' de ' + d.getFullYear();
  }

  // Vía de alta confianza: fecha completamente explícita (día+mes+año) cuyo día de la
  // semana declarado coincide con el real → se confía aunque "retroceda" en la secuencia,
  // porque corrige desvíos acumulados por notas previas ambiguas.
  if(dayExplicit !== null && monthExplicit !== null && yearExplicit !== null){
    const daysInMonth = new Date(yearExplicit, monthExplicit, 0).getDate();
    if(dayExplicit >= 1 && dayExplicit <= daysInMonth){
      const candidate = new Date(yearExplicit, monthExplicit - 1, dayExplicit);
      if(weekdayExplicit !== null && candidate.getDay() === weekdayExplicit){
        return { dateObj: candidate, label: makeLabel(candidate) };
      }
    }
  }

  // Vía estándar: se completan los datos faltantes heredando del último estado válido,
  // y se evita que una nota ambigua haga "retroceder" la fecha respecto a la secuencia.
  let monthVal = monthExplicit !== null ? monthExplicit : (lastValidDate ? lastValidDate.getMonth()+1 : null);
  let yearVal = yearExplicit;
  if(yearVal === null && lastValidDate) yearVal = lastValidDate.getFullYear();
  else if(yearVal !== null && lastValidDate && Math.abs(yearVal - lastValidDate.getFullYear()) > 1){
    yearVal = lastValidDate.getFullYear();
  }
  let dayVal = dayExplicit;

  let candidate = null;
  if(dayVal === null || dayVal < 1 || dayVal > 31 || monthVal === null || yearVal === null){
    candidate = lastValidDate ? addDays(lastValidDate,1) : null;
  } else {
    const daysInMonth = new Date(yearVal, monthVal, 0).getDate();
    if(dayVal > daysInMonth){
      candidate = lastValidDate ? addDays(lastValidDate,1) : null;
    } else {
      candidate = new Date(yearVal, monthVal-1, dayVal);
    }
  }
  if(lastValidDate && candidate && candidate < lastValidDate){
    candidate = addDays(lastValidDate,1);
  }
  if(!candidate){
    candidate = new Date(yearVal || 1900, (monthVal||1)-1, dayVal||1);
  }
  return { dateObj: candidate, label: makeLabel(candidate) };
}

/* ========================= PARSEO DEL EXPORT DE BOOKPLAYER ========================= */
function parseExport(text){
  const blocks = text.split('----');
  const entries = [];
  let bookTitle = '', bookSubtitle = '';
  let titleCaptured = false;
  for(const raw of blocks){
    const trimmed = raw.trim();
    if(!trimmed) continue;
    const lines = trimmed.split('\n');
    if(lines.length < 2) continue;
    const header = lines[0];
    const noteLine = lines.slice(1).join('\n').trim().replace(/^Nota:\s*/i,'').trim();
    if(!noteLine) continue;

    const tsMatch = header.match(/(\d{1,2}:\d{2}:\d{2})\s*$/);
    const timestamp = tsMatch ? tsMatch[1] : '';
    const chapMatch = header.match(/Cap[ií]tulo\s+(\d+)/i);
    const partMatch = header.match(/Part\s+(\d+)/i);
    const chapterLabel = chapMatch ? ('Capítulo ' + chapMatch[1]) : (header.replace(/\/?\s*\d{1,2}:\d{2}:\d{2}\s*$/,'').trim() || 'Sin capítulo');
    const part = partMatch ? parseInt(partMatch[1],10) : null;

    if(!titleCaptured){
      let t = header.replace(/\/?\s*\d{1,2}:\d{2}:\d{2}\s*$/,'');
      t = t.replace(/Cap[ií]tulo\s+\d+\s*[\u2013-]?\s*/i,'');
      const afterPart = t.replace(/Part\s+\d+:?/i,'');
      const bracketIdx = afterPart.indexOf('[');
      bookTitle = (bracketIdx > 0 ? afterPart.slice(0,bracketIdx) : afterPart).replace(/[:\-\u2013]+\s*$/,'').trim();
      const restAfterFirstBracket = afterPart.split(']')[1] || '';
      bookSubtitle = restAfterFirstBracket.split('[')[0].replace(/^[:\s]+/,'').trim();
      if(bookTitle) titleCaptured = true;
    }

    entries.push({ chapterLabel, part, timestamp, rawNote: noteLine });
  }
  return { entries, bookTitle, bookSubtitle };
}

/* ========================= CONSTRUCCIÓN DE BLOQUES (capítulo → fecha → notas) ========================= */
function buildBlocks(entries){
  const blocks = [];
  const flatNotes = [];
  let currentChapter = null, currentPart = null;
  let currentDateLabel = null, lastValidDate = null;
  let openGroup = null, pendingChapterBreak = false;
  let firstDate = null, lastDate = null;

  for(const entry of entries){
    if(entry.chapterLabel !== currentChapter){
      if(entry.part !== currentPart){
        blocks.push({ type:'partDivider', label:'Parte ' + entry.part });
        currentPart = entry.part;
      }
      blocks.push({ type:'chapterHeader', label: entry.chapterLabel });
      currentChapter = entry.chapterLabel;
      pendingChapterBreak = true;
      openGroup = null;
    }

    const cleaned = entry.rawNote.replace(/\s+/g,' ').trim();

    if(isDateNote(cleaned)){
      const resolved = resolveDate(cleaned, lastValidDate);
      lastValidDate = resolved.dateObj;
      currentDateLabel = resolved.label;
      if(!firstDate || resolved.dateObj < firstDate) firstDate = resolved.dateObj;
      if(!lastDate || resolved.dateObj > lastDate) lastDate = resolved.dateObj;
      openGroup = { type:'dateGroup', label: currentDateLabel, isCarryover:false, isPlaceholder:false, notes:[] };
      blocks.push(openGroup);
      pendingChapterBreak = false;
      continue;
    }

    const finalText = applyCorrections(cleaned);
    if(!openGroup){
      if(currentDateLabel === null){
        openGroup = { type:'dateGroup', label:'Antes de la primera fecha', isCarryover:false, isPlaceholder:true, notes:[] };
      } else {
        openGroup = { type:'dateGroup', label: currentDateLabel, isCarryover: pendingChapterBreak, isPlaceholder:false, notes:[] };
      }
      blocks.push(openGroup);
      pendingChapterBreak = false;
    }
    const noteObj = { ts: entry.timestamp, text: finalText };
    openGroup.notes.push(noteObj);
    flatNotes.push({ chapterLabel: currentChapter, dateLabel: openGroup.label, ts: entry.timestamp, text: finalText });
  }

  return { blocks, flatNotes, firstDate, lastDate };
}

/* ========================= PARSER KINDLE MY CLIPPINGS ========================= */
const KINDLE_MONTHS_MAP = {
  // Inglés
  january:1,february:2,march:3,april:4,may:5,june:6,
  july:7,august:8,september:9,october:10,november:11,december:12,
  // Español
  enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,
  julio:7,agosto:8,septiembre:9,octubre:10,noviembre:11,diciembre:12
};

function isKindleFormat(text){
  return text.includes('==========') && (
    /- (Your|Tu) (Highlight|Note|Bookmark|subrayado|nota|marcador)/i.test(text) ||
    /Added on |Añadido el /i.test(text)
  );
}

function parseKindleDate(str){
  if(!str) return null;
  // Intento nativo (funciona bien en inglés)
  const d = new Date(str);
  if(!isNaN(d.getTime()) && d.getFullYear() > 1990) return d;
  // Español: "1 de enero de 2020" o "jueves, 1 de enero de 2020"
  const sp = str.match(/(\d{1,2})\s+de\s+([a-záéíóúñ]+)\s+de\s+(\d{4})/i);
  if(sp){
    const m = KINDLE_MONTHS_MAP[foldAccents(sp[2].toLowerCase())];
    if(m) return new Date(parseInt(sp[3]), m - 1, parseInt(sp[1]));
  }
  // "5 February 2024" o "February 5, 2024"
  const en1 = str.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  const en2 = str.match(/([A-Za-z]+)\s+(\d{1,2})[,\s]+(\d{4})/);
  if(en1){ const m=KINDLE_MONTHS_MAP[en1[2].toLowerCase()]; if(m) return new Date(parseInt(en1[3]),m-1,parseInt(en1[1])); }
  if(en2){ const m=KINDLE_MONTHS_MAP[en2[1].toLowerCase()]; if(m) return new Date(parseInt(en2[3]),m-1,parseInt(en2[2])); }
  return null;
}

function parseKindleClippings(text){
  // Quitar BOM
  const clean = text.replace(/^\uFEFF/,'');
  const rawEntries = clean.split(/={5,}/);
  const booksMap = new Map();
  const seen = new Set();

  for(const raw of rawEntries){
    const lines = raw.split('\n').map(l=>l.trim());
    // Buscar la primera línea no vacía como título
    let titleIdx = -1;
    for(let i=0;i<lines.length;i++){ if(lines[i]){ titleIdx=i; break; } }
    if(titleIdx < 0) continue;

    const titleLine = lines[titleIdx];
    // El autor está entre los últimos paréntesis
    const authorMatch = titleLine.match(/^(.*)\(([^)]*)\)\s*$/);
    const bookTitle = (authorMatch ? authorMatch[1] : titleLine).trim().replace(/[\r\n]+/g,' ');
    const author = authorMatch ? authorMatch[2].trim() : '';
    if(!bookTitle) continue;

    // Línea de metadata (siguiente no vacía)
    let metaIdx = -1;
    for(let i=titleIdx+1;i<lines.length;i++){ if(lines[i]){ metaIdx=i; break; } }
    if(metaIdx < 0) continue;
    const metaLine = lines[metaIdx];

    // Ignorar marcadores sin contenido
    if(/bookmark|marcador/i.test(metaLine) && !/highlight|note|subrayado|nota/i.test(metaLine)) continue;

    // Tipo
    const isKindleNote = /\bnote\b|tu nota\b/i.test(metaLine);

    // Página / ubicación
    const pageM = metaLine.match(/(?:page|página|pág\.?)\s+(\d+)/i);
    const locM  = metaLine.match(/(?:location|ubicación|localización)\s+(\d+)/i);
    const pageStr = pageM ? 'p.' + pageM[1] : (locM ? 'loc.' + locM[1] : '');

    // Fecha
    const dateM = metaLine.match(/(?:Added on|Añadido el)\s+(?:\w+,\s+)?(.+?)(?:\s+\d{1,2}:\d{2}:\d{2}.*)?$/i);
    const date = parseKindleDate(dateM ? dateM[1].trim() : '');

    // Contenido: primeras líneas no vacías después de la siguiente línea en blanco
    let content = '';
    let pastMeta = false;
    for(let i=metaIdx+1;i<lines.length;i++){
      if(!pastMeta && lines[i] === ''){ pastMeta = true; continue; }
      if(lines[i]){ content += (content ? ' ' : '') + lines[i]; pastMeta = true; }
    }
    content = content.trim();
    if(!content) continue;

    // Deduplicar (Kindle crea duplicados al re-subrayar)
    const dupKey = bookTitle + '||' + content.slice(0,120);
    if(seen.has(dupKey)) continue;
    seen.add(dupKey);

    const key = bookTitle + '|||' + author;
    if(!booksMap.has(key)) booksMap.set(key, { title:bookTitle, author, entries:[] });
    booksMap.get(key).entries.push({ pageStr, date, content, isKindleNote });
  }
  return Array.from(booksMap.values());
}

function buildKindleBook(kb){
  const { title, author, entries } = kb;
  // Ordenar por fecha, luego por número de página
  entries.sort((a,b)=>{
    if(a.date && b.date){ const d=a.date-b.date; if(d!==0) return d; }
    const pa = a.pageStr.match(/\d+/), pb = b.pageStr.match(/\d+/);
    if(pa && pb) return parseInt(pa[0]) - parseInt(pb[0]);
    return 0;
  });

  const blocks = [], flatNotes = [];
  let firstDate=null, lastDate=null;
  let currentLabel=null, currentGroup=null;

  for(const e of entries){
    let label;
    if(e.date){
      label = WEEKDAYS_ES[e.date.getDay()] + ', ' + e.date.getDate() + ' de ' + MONTHS_ES[e.date.getMonth()] + ' de ' + e.date.getFullYear();
      if(!firstDate || e.date<firstDate) firstDate=e.date;
      if(!lastDate  || e.date>lastDate)  lastDate=e.date;
    } else {
      label = currentLabel || 'Sin fecha registrada';
    }

    const ts   = e.pageStr || (e.isKindleNote ? 'nota' : '—');
    const text = e.content;

    if(label !== currentLabel){
      currentLabel = label;
      currentGroup = { type:'dateGroup', label, isCarryover:false, isPlaceholder:!e.date, notes:[] };
      blocks.push(currentGroup);
    }
    currentGroup.notes.push({ ts, text });
    flatNotes.push({ chapterLabel:title, dateLabel:label, ts, text });
  }
  return { bookTitle:title, bookSubtitle:author, blocks, flatNotes, firstDate, lastDate, sourceKindle:true };
}

/* ========================= PARSER MYCLIPPINGS.IO ========================= */
function isMyClippingsIOFormat(text){
  return /^Notes:\s*\d+\)/m.test(text) &&
    !text.includes('==========') &&
    !/Cap[ií]tulo\s+\d+.*Part\s+\d+/m.test(text);
}

function parseTags(notesLine){
  return notesLine.replace(/^Notes:\s*/,'')
    .split(/\s*\d+\)\s*/).map(t=>t.trim()).filter(Boolean);
}

function parseMyClippingsIO(text, filename){
  const clean = text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const segments = clean.split(/\n{2,}/).map(s=>s.trim()).filter(Boolean);
  const entries = [];
  let i = 0;
  while(i < segments.length){
    const seg = segments[i];
    if(seg.startsWith('Notes:')){
      if(entries.length > 0 && entries[entries.length-1].tags.length===0)
        entries[entries.length-1].tags = parseTags(seg);
      i++; continue;
    }
    const highlight = seg.replace(/\.\.\.free plan limit/g,'…').trim();
    let tags = [];
    if(i+1 < segments.length && segments[i+1].startsWith('Notes:')){
      tags = parseTags(segments[i+1]); i++;
    }
    if(highlight) entries.push({ highlight, tags });
    i++;
  }
  const bookTitle = (filename||'Libro')
    .replace(/\.(txt|csv|html?)$/i,'')
    .replace(/\s*\((Spanish|English|Español)\s*(Edition|Edición)?\)\s*/gi,'')
    .replace(/\s*\(Astronomía\)\s*/gi,'')
    .trim() || 'Libro sin título';
  return { bookTitle, entries };
}

function buildMyClippingsBook(parsed){
  const { bookTitle, entries } = parsed;
  const blocks=[], flatNotes=[];
  const tagMap = new Map();
  const untagged = [];
  entries.forEach(e=>{
    if(e.tags.length===0) untagged.push(e);
    else { const t=e.tags[0]; if(!tagMap.has(t)) tagMap.set(t,[]); tagMap.get(t).push(e); }
  });
  let n=1;
  for(const [tag, items] of tagMap){
    const group={type:'dateGroup',label:'# '+tag,isCarryover:false,isPlaceholder:true,notes:[]};
    for(const e of items){
      const ts='#'+n++;
      const extra=e.tags.slice(1).length?' ['+e.tags.slice(1).join(', ')+']':'';
      group.notes.push({ts,text:e.highlight+extra});
      flatNotes.push({chapterLabel:bookTitle,dateLabel:group.label,ts,text:e.highlight+extra});
    }
    blocks.push(group);
  }
  if(untagged.length>0){
    const group={type:'dateGroup',label:'Sin etiquetar',isCarryover:false,isPlaceholder:true,notes:[]};
    for(const e of untagged){
      const ts='#'+n++;
      group.notes.push({ts,text:e.highlight});
      flatNotes.push({chapterLabel:bookTitle,dateLabel:'Sin etiquetar',ts,text:e.highlight});
    }
    blocks.push(group);
  }
  return {bookTitle,bookSubtitle:'myclippings.io',blocks,flatNotes,firstDate:null,lastDate:null,sourceMyclippings:true};
}

/* ========================= ESTADO GLOBAL ========================= */
let LIBRARY = [];
let currentBookIndex = -1;
let STATE = { blocks: [], flatNotes: [], bookTitle:'Notas', bookSubtitle:'' };
let flashIndex = 0;

/* ========================= RENDER ========================= */
function el(tag, cls, text){
  const e = document.createElement(tag);
  if(cls) e.className = cls;
  if(text !== undefined) e.textContent = text;
  return e;
}

function showWelcome(){
  document.getElementById('main').hidden = true;
  document.getElementById('libraryView').hidden = true;
  document.getElementById('welcomeView').hidden = false;
  document.getElementById('btnSearch').hidden = true;
  document.getElementById('btnCards').hidden = true;
  document.getElementById('btnExport').hidden = true;
  document.getElementById('btnPdf').hidden = true;
  document.getElementById('btnBack').hidden = true;
  document.getElementById('bookTitle').textContent = 'Mis Notas';
  document.getElementById('bookSubtitle').hidden = true;
  document.getElementById('statsLine').innerHTML = '';
}

function buildBook(text){
  const parsed = parseExport(text);
  const built = buildBlocks(parsed.entries);
  return {
    bookTitle: parsed.bookTitle || 'Notas',
    bookSubtitle: parsed.bookSubtitle || '',
    blocks: built.blocks,
    flatNotes: built.flatNotes,
    firstDate: built.firstDate,
    lastDate: built.lastDate
  };
}

function addBook(text){
  const book = buildBook(text);
  LIBRARY.push(book);
  return book;
}

function openBook(i){
  currentBookIndex = i;
  STATE = LIBRARY[i];
  flashIndex = 0;
  renderBookView();
  showView('book');
  window.scrollTo({top:0});
}

function showLibrary(){
  renderLibraryView();
  showView('library');
  window.scrollTo({top:0});
}

async function createOwnBook(){
  const name = await promptDialog('¿Cómo se llama tu libro de notas?', 'Ej. Mis notas', 'Mis notas');
  if(name === null) return; // cancelado
  const title = name.trim() || 'Mis notas';
  const group = { type:'dateGroup', label:'Notas generales', isCarryover:false, isPlaceholder:true, notes:[] };
  const book = {
    bookTitle: title, bookSubtitle: '',
    blocks: [group], flatNotes: [],
    firstDate: null, lastDate: null, sourceOwn: true
  };
  LIBRARY.push(book);
  const idx = LIBRARY.length - 1;
  saveLibrary();
  openBook(idx);
  showToast('Libro creado');
  // Abrir directo el editor para completar autor/género/audiolibro/portada
  setTimeout(()=> openBookMetaEditor(idx), 400);
}

function showView(which){
  document.getElementById('main').hidden = which !== 'book';
  document.getElementById('libraryView').hidden = which !== 'library';
  document.getElementById('welcomeView').hidden = true;
  document.getElementById('btnSearch').hidden = which !== 'book';
  document.getElementById('btnCards').hidden = which !== 'book';
  document.getElementById('btnExport').hidden = which !== 'book';
  document.getElementById('btnPdf').hidden = which !== 'book';
  document.getElementById('btnBack').hidden = which !== 'book';
  document.getElementById('btnEditBook').hidden = which !== 'book';
  if(which !== 'book') document.getElementById('searchRow').hidden = true;
  document.getElementById('emptyState').hidden = !(which === 'book' && STATE.flatNotes.length === 0);
  const stb = document.getElementById('btnScrollTop');
  if(stb) stb.classList.remove('show');
  renderHeader(which);
}

function renderHeader(which){
  const statsEl = document.getElementById('statsLine');
  const subEl = document.getElementById('bookSubtitle');
  statsEl.innerHTML = '';
  if(which === 'library'){
    document.getElementById('bookTitle').textContent = 'Tu biblioteca';
    subEl.hidden = true;
    const totalNotes = LIBRARY.reduce((s,b)=>s+b.flatNotes.length, 0);
    statsEl.appendChild(el('span','stat-chip', LIBRARY.length + (LIBRARY.length===1?' libro':' libros')));
    statsEl.appendChild(el('span','stat-chip', totalNotes.toLocaleString('es-MX') + ' notas en total'));
  } else {
    const book = STATE;
    document.getElementById('bookTitle').textContent = book.bookTitle;
    if(book.bookSubtitle){ subEl.textContent = book.bookSubtitle; subEl.hidden = false; } else { subEl.hidden = true; }
    const chapters = new Set(book.blocks.filter(b=>b.type==='chapterHeader').map(b=>b.label));
    let rangeText = '';
    if(book.firstDate && book.lastDate){
      const f = book.firstDate, l = book.lastDate;
      rangeText = MONTHS_ES[f.getMonth()].slice(0,3) + ' ' + f.getFullYear() + ' – ' + MONTHS_ES[l.getMonth()].slice(0,3) + ' ' + l.getFullYear();
    }
    statsEl.appendChild(el('span','stat-chip', book.flatNotes.length.toLocaleString('es-MX') + ' notas'));
    statsEl.appendChild(el('span','stat-chip', chapters.size + ' capítulos'));
    if(rangeText) statsEl.appendChild(el('span','stat-chip', rangeText));
    if(book.genre) statsEl.appendChild(el('span','tag-genre', book.genre));
    if(book.isAudiobook){
      let audioTxt = '🎧 Audiolibro';
      if(book.duration) audioTxt += ' · ' + book.duration;
      if(book.startDate) audioTxt += ' · inició ' + book.startDate;
      if(book.endDate) audioTxt += ' · terminó ' + book.endDate;
      statsEl.appendChild(el('span','tag-audio', audioTxt));
    } else if(book.totalPages || book.startDate || book.endDate){
      let pTxt = book.totalPages ? '📖 ' + book.totalPages + ' págs.' : '📖';
      if(book.startDate) pTxt += ' · inició ' + book.startDate;
      if(book.endDate) pTxt += ' · terminó ' + book.endDate;
      statsEl.appendChild(el('span','tag-audio', pTxt));
    }
  }
}

function bookMeta(book){
  let meta = book.flatNotes.length.toLocaleString('es-MX') + ' notas';
  if(book.firstDate && book.lastDate){
    meta += ' · ' + MONTHS_ES[book.firstDate.getMonth()].slice(0,3) + ' ' + book.firstDate.getFullYear() +
            ' – ' + MONTHS_ES[book.lastDate.getMonth()].slice(0,3) + ' ' + book.lastDate.getFullYear();
  }
  return meta;
}

function renderLibraryView(){
  const grid = document.getElementById('libGrid');
  grid.innerHTML = '';
  if(LIBRARY.length === 0){
    grid.appendChild(el('div','lib-empty','Aún no has cargado ningún libro.'));
    return;
  }
  LIBRARY.forEach((book, i)=>{
    const card = document.createElement('div');
    card.className = 'lib-card';
    card.style.setProperty('--book-color', book.color || '#0A84FF');

    // Portada / avatar
    const cover = document.createElement('div');
    cover.className = 'lib-cover';
    if(book.coverImage){
      cover.style.background = 'transparent';
      const img = document.createElement('img');
      img.src = book.coverImage; img.alt = book.bookTitle;
      cover.appendChild(img);
    } else {
      cover.style.background = (book.color || '#0A84FF');
      cover.textContent = book.coverEmoji || '📘';
    }

    const left = document.createElement('div');
    left.style.cssText = 'min-width:0; flex:1;';

    const titleRow = document.createElement('div');
    titleRow.style.cssText = 'display:flex; align-items:center; gap:7px; flex-wrap:wrap; margin-bottom:2px;';
    const titleEl = el('span','lib-card-title', book.bookTitle);
    const tagClass = book.sourceKindle ? 'tag-kindle' : book.sourceMyclippings ? 'tag-mc' : book.sourceOwn ? 'tag-bp' : 'tag-bp';
    const tagText  = book.sourceKindle ? 'Kindle' : book.sourceMyclippings ? 'myclippings.io' : book.sourceOwn ? 'Mis notas' : 'Bookplayer';
    titleRow.appendChild(titleEl);
    titleRow.appendChild(el('span', tagClass, tagText));
    if(book.isAudiobook) titleRow.appendChild(el('span','tag-audio','🎧'+(book.duration?' '+book.duration:'')));
    else if(book.totalPages) titleRow.appendChild(el('span','tag-audio','📖 '+book.totalPages+' págs.'));
    left.appendChild(titleRow);

    if(book.bookSubtitle) left.appendChild(el('div','lib-card-author', book.bookSubtitle));

    const metaRow = document.createElement('div');
    metaRow.style.cssText = 'display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:4px;';
    if(book.genre) metaRow.appendChild(el('span','tag-genre', book.genre));
    metaRow.appendChild(el('span','lib-card-meta', bookMeta(book)));
    left.appendChild(metaRow);

    const right = document.createElement('div');
    right.className = 'lib-card-right';

    // Botón editar metadatos
    const editBtn = document.createElement('button');
    editBtn.className = 'lib-pdf-btn';
    editBtn.title = 'Editar libro';
    editBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>';
    editBtn.addEventListener('click', (e)=>{ e.stopPropagation(); openBookMetaEditor(i); });

    // Botón PDF
    const pdfBtn = document.createElement('button');
    pdfBtn.className = 'lib-pdf-btn';
    pdfBtn.title = 'Generar PDF';
    pdfBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>';
    pdfBtn.addEventListener('click', (e)=>{
      e.stopPropagation();
      showToast('Generando PDF de «' + book.bookTitle + '»…');
      generateAndSavePDF(book);
    });

    const delBtn = document.createElement('button');
    delBtn.className = 'lib-del-btn';
    delBtn.title = 'Eliminar libro';
    delBtn.textContent = '×';
    delBtn.addEventListener('click', async (e)=>{
      e.stopPropagation();
      const ok = await confirmDialog('¿Eliminar «' + book.bookTitle + '» de la biblioteca?', 'Eliminar');
      if(ok) deleteBook(i);
    });

    const arrow = document.createElement('span');
    arrow.className = 'lib-card-arrow';
    arrow.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';

    right.appendChild(editBtn);
    right.appendChild(pdfBtn);
    right.appendChild(delBtn);
    right.appendChild(arrow);
    card.appendChild(cover);
    card.appendChild(left);
    card.appendChild(right);

    // Click en la tarjeta (no en los botones) → abrir libro
    card.addEventListener('click', ()=> openBook(i));
    grid.appendChild(card);
  });
}

function renderBookView(){
  const book=STATE;
  const main=document.getElementById('main');
  main.innerHTML='';

  // Botón de exportar a Obsidian — arriba de todo, siempre visible sin scroll
  if(book.flatNotes.length > 0){
    const srBtnTop = document.createElement('button');
    srBtnTop.className = 'primary-btn';
    srBtnTop.style.cssText = 'width:100%; margin-bottom:18px; display:flex; align-items:center; justify-content:center; gap:8px;';
    srBtnTop.innerHTML = '🧠 Enviar tarjetas a Obsidian (Spaced Repetition)';
    srBtnTop.addEventListener('click', ()=> exportToObsidianSR(book));
    main.appendChild(srBtnTop);
  }

  let partSection=null, chapterSection=null, timelineEl=null;

  book.blocks.forEach((b,bi)=>{
    if(b.type==='partDivider'){
      partSection=el('section','part-section');
      partSection.appendChild(el('div','part-divider',b.label));
      main.appendChild(partSection);
      chapterSection=null;
    } else if(b.type==='chapterHeader'){
      chapterSection=el('section','chapter-section');
      const div=el('div','chapter-divider');
      div.appendChild(el('span','eyebrow-tag',b.label));
      div.appendChild(el('span','rule'));
      chapterSection.appendChild(div);
      timelineEl=el('div','timeline');
      chapterSection.appendChild(timelineEl);
      (partSection||main).appendChild(chapterSection);
    } else if(b.type==='dateGroup'){
      if(!timelineEl){ timelineEl=el('div','timeline'); main.appendChild(timelineEl); }
      const item=el('div','tl-item');
      const card=el('div','card');
      const head=el('div','card-head');
      const dateSpan=el('span','card-date'+(b.isPlaceholder?' placeholder':''),b.label);
      head.appendChild(dateSpan);
      if(b.isCarryover) head.appendChild(el('span','tag-continua','continúa'));
      card.appendChild(head);
      const ul=el('ul','notes');
      let searchBlob=b.label.toLowerCase();

      b.notes.forEach((n,ni)=>{
        const li=document.createElement('li');
        li.className='note-row'+(n.userCreated?' user-note-row':'');
        const tsSpan=el('span','ts'+(n.userCreated?' ts-user':''),n.ts);
        const nc=el('div','note-content');
        nc.appendChild(el('span','note-text',n.text));
        if(n.userNote){ nc.appendChild(el('div','user-annotation','✏️ '+n.userNote)); }
        // Botón editar
        const editBtn=document.createElement('button');
        editBtn.className='note-edit-btn';
        editBtn.setAttribute('aria-label','Editar');
        editBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>';
        editBtn.addEventListener('click',(e)=>{ e.stopPropagation(); openEditor(bi,ni); });
        li.appendChild(tsSpan); li.appendChild(nc); li.appendChild(editBtn);
        ul.appendChild(li);
        searchBlob+=' '+n.text.toLowerCase();
      });

      card.appendChild(ul);

      // Botón añadir nota personal
      const addBtn=document.createElement('button');
      addBtn.className='add-note-btn';
      addBtn.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg> Añadir mi nota';
      addBtn.addEventListener('click',()=> openEditor(bi,-1));
      card.appendChild(addBtn);

      item.appendChild(card);
      item.dataset.search=searchBlob;
      timelineEl.appendChild(item);
    }
  });

  const footerBtn = document.createElement('button');
  footerBtn.className = 'ghost-btn';
  footerBtn.style.cssText = 'width:100%; margin-top:10px;';
  footerBtn.textContent = '+ Cargar más notas a tu biblioteca';
  footerBtn.addEventListener('click', showUploadPanel);
  main.appendChild(footerBtn);

  const searchInput = document.getElementById('searchInput');
  if(searchInput) applySearch(searchInput.value || '');
}

/* ========================= BÚSQUEDA ========================= */
function applySearch(query){
  const q = query.trim().toLowerCase();
  let matches = 0;
  document.querySelectorAll('.tl-item').forEach(item=>{
    const ok = q === '' || (item.dataset.search || '').includes(q);
    item.style.display = ok ? '' : 'none';
    if(ok && q !== '') matches++;
  });
  document.querySelectorAll('.chapter-section').forEach(sec=>{
    const any = Array.from(sec.querySelectorAll('.tl-item')).some(it=>it.style.display !== 'none');
    sec.style.display = any ? '' : 'none';
  });
  document.querySelectorAll('.part-section').forEach(sec=>{
    const any = Array.from(sec.querySelectorAll('.chapter-section')).some(cs=>cs.style.display !== 'none');
    sec.style.display = any ? '' : 'none';
  });
  document.getElementById('searchCount').textContent = q === '' ? '' : (matches + (matches===1 ? ' resultado' : ' resultados'));
}

/* ========================= MODO TARJETAS ========================= */
function openFlashcards(){
  if(STATE.flatNotes.length === 0) return;
  flashIndex = 0;
  document.getElementById('flashOverlay').hidden = false;
  showFlashcard();
}
function closeFlashcards(){ document.getElementById('flashOverlay').hidden = true; }
function showFlashcard(){
  const n = STATE.flatNotes[flashIndex];
  document.getElementById('flashContext').textContent = n.chapterLabel + ' · ' + n.dateLabel;
  document.getElementById('flashText').textContent = n.text;
  document.getElementById('flashTs').textContent = n.ts;
  document.getElementById('flashProgress').textContent = (flashIndex+1) + ' / ' + STATE.flatNotes.length;
  document.getElementById('flashPrev').disabled = flashIndex === 0;
  document.getElementById('flashNext').disabled = flashIndex === STATE.flatNotes.length - 1;
}
function flashStep(delta){
  const next = flashIndex + delta;
  if(next < 0 || next >= STATE.flatNotes.length) return;
  flashIndex = next;
  showFlashcard();
}

/* ========================= EXPORTAR MARKDOWN ========================= */
/* ========================= HOJA DE COPIA MANUAL (fallback confiable) ========================= */
// Cuando el share nativo no está disponible o falla, mostramos el texto DENTRO de la app
// con un botón de copiar que se ejecuta en respuesta directa al toque del usuario — esto
// es lo único 100% confiable en iOS Safari, ya que abrir pestañas/descargas intermedias
// rompe el "gesto de usuario" que el portapapeles exige.
/* ========================= DIÁLOGOS PROPIOS (prompt/confirm no funcionan en apps standalone de iOS) ========================= */
function promptDialog(title, placeholder, defaultValue){
  return new Promise((resolve)=>{
    const overlay = document.getElementById('promptOverlay');
    const input = document.getElementById('promptInput');
    document.getElementById('promptTitle').textContent = title;
    input.placeholder = placeholder || '';
    input.value = defaultValue || '';
    overlay.hidden = false;
    setTimeout(()=>{ input.focus(); input.select(); }, 150);

    function cleanup(result){
      overlay.hidden = true;
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      input.removeEventListener('keydown', onKey);
      resolve(result);
    }
    const okBtn = document.getElementById('promptOk');
    const cancelBtn = document.getElementById('promptCancel');
    function onOk(){ cleanup(input.value); }
    function onCancel(){ cleanup(null); }
    function onKey(e){ if(e.key==='Enter'){ e.preventDefault(); onOk(); } }
    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    input.addEventListener('keydown', onKey);
  });
}

function confirmDialog(message, confirmLabel){
  return new Promise((resolve)=>{
    const overlay = document.getElementById('confirmOverlay');
    document.getElementById('confirmTitle').textContent = message;
    document.getElementById('confirmOk').textContent = confirmLabel || 'Eliminar';
    overlay.hidden = false;

    function cleanup(result){
      overlay.hidden = true;
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      resolve(result);
    }
    const okBtn = document.getElementById('confirmOk');
    const cancelBtn = document.getElementById('confirmCancel');
    function onOk(){ cleanup(true); }
    function onCancel(){ cleanup(false); }
    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
  });
}

function openCopySheet(title, text){
  document.getElementById('copySheetTitle').textContent = title;
  const ta = document.getElementById('copySheetText');
  ta.value = text;
  document.getElementById('copySheetOverlay').hidden = false;
  setTimeout(()=>{ ta.focus(); ta.select(); }, 150);
}
function closeCopySheet(){
  document.getElementById('copySheetOverlay').hidden = true;
}
function copyCopySheetText(){
  const ta = document.getElementById('copySheetText');
  ta.focus(); ta.select();
  let copied = false;
  try { copied = document.execCommand('copy'); } catch(e){}
  if(copied){
    showToast('✓ Copiado — pégalo en Obsidian o donde quieras');
    return;
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(ta.value)
      .then(()=> showToast('✓ Copiado — pégalo en Obsidian o donde quieras'))
      .catch(()=> showToast('No se pudo copiar automático — selecciona el texto y copia manual'));
  } else {
    showToast('Selecciona el texto de arriba y cópialo manualmente');
  }
}

// Intenta compartir un archivo de texto vía Web Share API; si no se puede, muestra la
// hoja de copia manual como respaldo. `mime` en 'text/plain' tiene el soporte más amplio
// en iOS para compartir archivos (más que 'text/markdown', que Safari a veces rechaza).
async function shareOrShowCopySheet(text, filename, shareTitle, sheetTitle){
  if(navigator.share){
    try {
      const file = new File([text], filename, { type:'text/plain' });
      const canFiles = navigator.canShare ? navigator.canShare({ files:[file] }) : true;
      if(canFiles){
        await navigator.share({ files:[file], title: shareTitle });
        return;
      }
    } catch(e){
      if(e.name === 'AbortError') return; // el usuario canceló el share, no es error
      // cualquier otro fallo -> seguimos al respaldo de abajo
    }
  }
  openCopySheet(sheetTitle, text);
}

function buildMarkdownText(){
  const lines = [];
  lines.push('# ' + STATE.bookTitle);
  if(STATE.bookSubtitle) lines.push('*' + STATE.bookSubtitle + '*');
  lines.push('');
  lines.push('> Notas de Bookplayer reorganizadas por capítulo y fecha.');
  lines.push('');
  for(const b of STATE.blocks){
    if(b.type === 'partDivider'){ lines.push('\n# ' + b.label + '\n'); }
    else if(b.type === 'chapterHeader'){ lines.push('\n## ' + b.label + '\n'); }
    else if(b.type === 'dateGroup'){
      lines.push('> [!quote] ' + b.label + (b.isCarryover ? ' (continúa)' : ''));
      for(const n of b.notes) lines.push('> - `' + n.ts + '` ' + n.text);
      lines.push('');
    }
  }
  return lines.join('\n');
}

async function exportMarkdown(){
  const md = buildMarkdownText();
  const slug = foldAccents(STATE.bookTitle.toLowerCase()).replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'') || 'notas';
  showToast('Preparando markdown…');
  await shareOrShowCopySheet(md, slug + '.md', STATE.bookTitle + ' — Notas', STATE.bookTitle + ' — Markdown');
}

/* ========================= EXPORTAR A OBSIDIAN — SPACED REPETITION ========================= */
// Genera tarjetas en formato "multi-line basic" del plugin Spaced Repetition
// (st3v3nmw/obsidian-spaced-repetition): Pregunta \n ? \n Respuesta, separadas por línea en blanco.
function buildObsidianSRMarkdown(book){
  const lines = [];
  lines.push('#flashcards');
  lines.push('');
  lines.push('# ' + book.bookTitle);
  if(book.bookSubtitle) lines.push('*' + book.bookSubtitle + '*');
  lines.push('');

  let currentChapter = '';
  for(const b of book.blocks){
    if(b.type === 'chapterHeader'){ currentChapter = b.label; continue; }
    if(b.type !== 'dateGroup') continue;
    for(const n of b.notes){
      const contextBits = [book.bookTitle];
      if(currentChapter) contextBits.push(currentChapter);
      contextBits.push(b.label);
      const front = '**' + contextBits.join(' · ') + '**' + (n.ts && n.ts !== '✏️' ? '  `' + n.ts + '`' : '');
      let back = n.text;
      if(n.userNote) back += '\n\n💭 ' + n.userNote;
      lines.push(front);
      lines.push('?');
      lines.push(back);
      lines.push('');
    }
  }
  return lines.join('\n');
}

async function exportToObsidianSR(book){
  const md = buildObsidianSRMarkdown(book);
  const slug = (foldAccents(book.bookTitle.toLowerCase()).replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'') || 'notas');
  showToast('Preparando tarjetas de estudio…');
  await shareOrShowCopySheet(md, slug + ' - tarjetas SR.md', book.bookTitle + ' — Tarjetas SR', book.bookTitle + ' — Tarjetas SR');
}

/* ========================= PROCESAMIENTO DE ARCHIVOS NUEVOS ========================= */
function processNewFiles(items){
  let added=0, kindleDetected=false;
  const emptyNames=[];
  for(const {name,text} of items){
    if(isKindleFormat(text)){
      kindleDetected=true;
      const kbs=parseKindleClippings(text);
      for(const kb of kbs){ const b=buildKindleBook(kb); if(b.flatNotes.length>0){LIBRARY.push(b);added++;} }
      if(kbs.length===0) emptyNames.push(name||'archivo');
    } else if(isMyClippingsIOFormat(text)){
      const parsed=parseMyClippingsIO(text,name);
      const b=buildMyClippingsBook(parsed);
      if(b.flatNotes.length>0){LIBRARY.push(b);added++;}
      else emptyNames.push(name||'archivo');
    } else {
      const b=buildBook(text);
      if(b.flatNotes.length>0){LIBRARY.push(b);added++;}
      else emptyNames.push(name||'archivo');
    }
  }
  return {added,emptyNames,kindleDetected};
}

function finishUpload(added, emptyNames){
  const status = document.getElementById('uploadStatus');
  if(added === 0){
    status.textContent = 'No se reconoció ningún marcador de Bookplayer en ' + (emptyNames.length > 1 ? 'esos archivos.' : 'ese archivo. Asegúrate de que sea un export de marcadores (.txt) de Bookplayer.');
    return;
  }
  status.textContent = 'Listo — se añadi' + (added > 1 ? 'eron ' + added + ' libros' : 'ó 1 libro') + ' a tu biblioteca.' +
    (emptyNames.length ? ' (' + emptyNames.length + ' no se reconocieron.)' : '');
  document.getElementById('uploadPanel').hidden = true;
  document.getElementById('uploadText').value = '';
  if(LIBRARY.length > 1){ showLibrary(); } else { openBook(0); }
}

function readFileAsText(file){
  return new Promise((resolve, reject)=>{
    const reader = new FileReader();
    reader.onload = ()=> resolve({ name: file.name, text: reader.result });
    reader.onerror = reject;
    reader.readAsText(file);
  });
}

async function handleFileList(fileList){
  const files = Array.from(fileList || []).filter(f => /\.txt$/i.test(f.name));
  if(files.length === 0){ showToast('Solo se aceptan archivos .txt de Bookplayer o Kindle'); return; }
  showToast('Procesando…');
  const results = await Promise.all(files.map(readFileAsText));
  const { added, emptyNames, kindleDetected } = processNewFiles(results);
  if(added === 0){ showToast('No se reconoció el formato del archivo'); return; }

  saveLibrary(); // 💾 Persistir inmediatamente

  if(kindleDetected && added > 1){
    showLibrary();
    showToast('✓ ' + added + ' libros de Kindle guardados');
  } else {
    if(LIBRARY.length > 1){ showLibrary(); } else { openBook(LIBRARY.length - 1); }
    showToast('✓ «' + LIBRARY[LIBRARY.length-1].bookTitle + '» guardado');
  }
}

/* ========================= GENERACIÓN DE PDF ========================= */
function escHtml(s){ return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function buildPrintHTML(book){
  const chapCount=new Set(book.blocks.filter(b=>b.type==='chapterHeader').map(b=>b.label)).size;
  let range='';
  if(book.firstDate&&book.lastDate){
    const f=book.firstDate,l=book.lastDate;
    range=MONTHS_ES[f.getMonth()].slice(0,3)+' '+f.getFullYear()+' – '+MONTHS_ES[l.getMonth()].slice(0,3)+' '+l.getFullYear();
  }
  const body=book.blocks.map(b=>{
    if(b.type==='partDivider') return `<h2 class="part">${escHtml(b.label)}</h2>`;
    if(b.type==='chapterHeader') return `<div class="chap"><span>${escHtml(b.label.toUpperCase())}</span><hr></div>`;
    if(b.type==='dateGroup'){
      const ns=b.notes.map(n=>{
        const ua=n.userNote?`<div class="ua">✏️ ${escHtml(n.userNote)}</div>`:'';
        const uc=n.userCreated?'user-note':'';
        return `<li class="${uc}"><span class="ts">${escHtml(n.ts)}</span><div class="nc"><span class="txt">${escHtml(n.text)}</span>${ua}</div></li>`;
      }).join('');
      return `<div class="card${b.isPlaceholder?' placeholder':''}">
        <div class="date">${escHtml(b.label)}${b.isCarryover?'<span class="cont"> continúa</span>':''}</div>
        <ul>${ns}</ul></div>`;
    }
    return '';
  }).join('\n');
  return `<!doctype html><html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escHtml(book.bookTitle)}</title>
<style>
*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;box-sizing:border-box;}
@page{margin:1.6cm 1.5cm;}
html{background:#F5F5F7;}
body{font-family:-apple-system,Helvetica,Arial,sans-serif;background:#F5F5F7;color:#1D1D1F;margin:0;padding:20px;}
.print-btn{display:block;width:100%;max-width:360px;margin:0 auto 20px;background:#0A84FF;color:#fff;border:none;border-radius:12px;padding:14px;font-size:15px;font-weight:700;cursor:pointer;}
@media print{.print-btn,.back-btn{display:none!important;}}
h1{font-size:20pt;font-weight:800;letter-spacing:-.015em;margin:0 0 3px;}
.sub{font-size:10pt;color:#6E6E73;margin:0 0 4px;}
.meta{font-size:8pt;color:#6E6E73;margin:0 0 18px;}
h2.part{font-size:14pt;font-weight:800;margin:20pt 0 8pt;page-break-after:avoid;}
.chap{display:flex;align-items:center;gap:8px;margin:14pt 0 7pt;page-break-after:avoid;}
.chap span{font-size:7pt;font-weight:700;color:#6E6E73;white-space:nowrap;}
.chap hr{flex:1;border:none;border-top:.5px solid #D1D1D6;margin:0;}
.card{background:#fff;border-radius:10pt;border:.4pt solid #E5E5EA;border-left:3.5pt solid #0A84FF;padding:10pt 13pt;margin-bottom:9pt;page-break-inside:avoid;}
.card.placeholder{border-left-color:#6E6E73;}
.date{font-size:10.5pt;font-weight:700;margin-bottom:7pt;}
.cont{font-size:7pt;font-weight:600;color:#6E6E73;background:#F0F0F2;padding:1pt 5pt;border-radius:10pt;margin-left:6pt;}
ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5pt;}
li{display:flex;gap:7pt;align-items:flex-start;}
li.user-note .ts{background:#E8F2FF;color:#0A84FF;}
.ts{font-family:ui-monospace,"SF Mono",monospace;font-size:6.5pt;font-weight:600;color:#7A5B00;background:#FFF6DC;padding:1.5pt 5pt;border-radius:10pt;white-space:nowrap;flex-shrink:0;margin-top:1pt;}
.nc{flex:1;}
.txt{font-size:9.5pt;line-height:1.45;}
.ua{margin-top:4pt;font-size:8.5pt;color:#0A84FF;background:#E8F2FF;padding:4pt 8pt;border-radius:6pt;border-left:2pt solid #0A84FF;}
</style>
</head><body>
<button class="print-btn" onclick="window.print()">🖨 Imprimir / Guardar como PDF</button>
<h1>${escHtml(book.bookTitle)}</h1>
${book.bookSubtitle?`<p class="sub">${escHtml(book.bookSubtitle)}</p>`:''}
<p class="meta">${book.flatNotes.length.toLocaleString('es-MX')} notas${chapCount?' · '+chapCount+' capítulos':''}${range?' · '+range:''}</p>
${body}
<button class="print-btn" onclick="window.print()">🖨 Imprimir / Guardar como PDF</button>
</body></html>`;
}

async function generateAndSavePDF(book){
  showToast('Preparando PDF…');
  const html=buildPrintHTML(book);
  const slug=(foldAccents(book.bookTitle.toLowerCase()).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')||'notas').slice(0,40);
  if(navigator.share){
    const file=new File([html],slug+'.html',{type:'text/html'});
    const canFiles=navigator.canShare?navigator.canShare({files:[file]}):false;
    if(canFiles){
      try{ await navigator.share({files:[file],title:book.bookTitle}); return; }
      catch(e){ if(e.name==='AbortError') return; }
    }
  }
  const blob=new Blob([html],{type:'text/html;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const win=window.open(url,'_blank');
  if(!win) window.location.href=url;
}

/* ========================= EDICIÓN DE NOTAS ========================= */
let _editTarget=null; // {bi,ni} o {bi,ni:-1} para nota nueva

function openEditor(bi,ni){
  const b=STATE.blocks[bi];
  const note=ni>=0?b.notes[ni]:null;
  _editTarget={bi,ni};
  document.getElementById('edCtx').textContent=STATE.bookTitle+' · '+b.label;
  document.getElementById('edText').value=note?note.text:'';
  document.getElementById('edPersonal').value=note&&note.userNote?note.userNote:'';
  document.getElementById('edDel').hidden=!note||!note.userCreated;
  document.getElementById('editorOverlay').hidden=false;
  setTimeout(()=>document.getElementById(note?'edPersonal':'edText').focus(),120);
}

function closeEditor(){ _editTarget=null; document.getElementById('editorOverlay').hidden=true; }

function saveEditor(){
  if(!_editTarget) return;
  const {bi,ni}=_editTarget;
  const text=document.getElementById('edText').value.trim();
  const personal=document.getElementById('edPersonal').value.trim();
  if(!text&&!personal){ closeEditor(); return; }
  if(ni===-1){
    STATE.blocks[bi].notes.push({ts:'✏️',text:text||personal,userNote:text?personal:'',userCreated:true});
  } else {
    if(!text){ deleteEditorNote(); return; }
    STATE.blocks[bi].notes[ni].text=text;
    STATE.blocks[bi].notes[ni].userNote=personal;
  }
  STATE.flatNotes=deriveFlatNotes(STATE.blocks,STATE.bookTitle);
  LIBRARY[currentBookIndex]=STATE;
  saveLibrary();
  closeEditor();
  renderBookView();
}

function deleteEditorNote(){
  if(!_editTarget||_editTarget.ni<0) return;
  const {bi,ni}=_editTarget;
  STATE.blocks[bi].notes.splice(ni,1);
  STATE.flatNotes=deriveFlatNotes(STATE.blocks,STATE.bookTitle);
  LIBRARY[currentBookIndex]=STATE;
  saveLibrary();
  closeEditor();
  renderBookView();
  showToast('Nota eliminada');
}

/* ========================= EDITOR DE METADATOS DEL LIBRO ========================= */
const COVER_EMOJIS = ['📘','📗','📙','📕','📔','📖','🗞️','📜','🎧','🕰️','⚔️','🚀','🔬','🧠','🌌','☠️','🏛️','🗺️'];
const COVER_COLORS = ['#0A84FF','#FF6B35','#30B050','#FF3B30','#AF52DE','#FF9500','#5AC8FA','#7A5B00','#1D1D1F','#FF2D55'];
let _metaEditIndex = -1;
let _metaSelectedEmoji = '📘';
let _metaSelectedColor = '#0A84FF';
let _metaCoverImage = ''; // dataURL base64 o '' si no hay

// Redimensiona la imagen a un cuadrado pequeño para no reventar localStorage
function resizeImageFile(file){
  return new Promise((resolve, reject)=>{
    const reader = new FileReader();
    reader.onload = ()=>{
      const img = new Image();
      img.onload = ()=>{
        const SIZE = 240;
        const canvas = document.createElement('canvas');
        canvas.width = SIZE; canvas.height = SIZE;
        const ctx = canvas.getContext('2d');
        // Recorte centrado tipo "cover"
        const scale = Math.max(SIZE/img.width, SIZE/img.height);
        const w = img.width*scale, h = img.height*scale;
        ctx.drawImage(img, (SIZE-w)/2, (SIZE-h)/2, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = ()=> reject(new Error('No se pudo leer la imagen'));
      img.src = reader.result;
    };
    reader.onerror = ()=> reject(new Error('No se pudo leer el archivo'));
    reader.readAsDataURL(file);
  });
}

function updateCoverPreview(){
  const preview = document.getElementById('metaCoverPreview');
  const removeBtn = document.getElementById('mCoverRemove');
  if(_metaCoverImage){
    preview.innerHTML = '<img src="'+_metaCoverImage+'" alt="Portada">';
    preview.style.background = 'transparent';
    removeBtn.hidden = false;
  } else {
    preview.textContent = _metaSelectedEmoji;
    preview.style.background = _metaSelectedColor;
    removeBtn.hidden = true;
  }
}

function openBookMetaEditor(i){
  const book = LIBRARY[i];
  _metaEditIndex = i;
  _metaSelectedEmoji = book.coverEmoji || '📘';
  _metaSelectedColor = book.color || '#0A84FF';
  _metaCoverImage = book.coverImage || '';

  document.getElementById('mTitle').value = book.bookTitle || '';
  document.getElementById('mAuthor').value = book.bookSubtitle || '';
  document.getElementById('mGenre').value = book.genre || '';
  document.getElementById('mIsAudiobook').checked = !!book.isAudiobook;
  document.getElementById('audiobookFields').hidden = !book.isAudiobook;
  document.getElementById('pagesFields').hidden = !!book.isAudiobook;
  document.getElementById('mDuration').value = book.duration || '';
  document.getElementById('mPages').value = book.totalPages || '';
  document.getElementById('mStartDate').value = book.startDate || '';
  document.getElementById('mEndDate').value = book.endDate || '';

  updateCoverPreview();

  const eGrid = document.getElementById('emojiGrid');
  eGrid.innerHTML = '';
  COVER_EMOJIS.forEach(em=>{
    const opt = document.createElement('div');
    opt.className = 'emoji-opt' + (em===_metaSelectedEmoji && !_metaCoverImage ? ' selected':'');
    opt.textContent = em;
    opt.addEventListener('click', ()=>{
      _metaSelectedEmoji = em;
      _metaCoverImage = ''; // elegir emoji quita la imagen subida
      updateCoverPreview();
      eGrid.querySelectorAll('.emoji-opt').forEach(o=>o.classList.remove('selected'));
      opt.classList.add('selected');
    });
    eGrid.appendChild(opt);
  });

  const cGrid = document.getElementById('colorGrid');
  cGrid.innerHTML = '';
  COVER_COLORS.forEach(col=>{
    const opt = document.createElement('div');
    opt.className = 'color-opt' + (col===_metaSelectedColor ? ' selected':'');
    opt.style.background = col;
    opt.addEventListener('click', ()=>{
      _metaSelectedColor = col;
      updateCoverPreview();
      cGrid.querySelectorAll('.color-opt').forEach(o=>o.classList.remove('selected'));
      opt.classList.add('selected');
    });
    cGrid.appendChild(opt);
  });

  document.getElementById('metaEditorOverlay').hidden = false;
}

function closeBookMetaEditor(){
  document.getElementById('metaEditorOverlay').hidden = true;
  _metaEditIndex = -1;
}

function saveBookMetaEditor(){
  if(_metaEditIndex < 0) return;
  try{
    const book = LIBRARY[_metaEditIndex];
    const newTitle = document.getElementById('mTitle').value.trim();
    book.bookTitle = newTitle || book.bookTitle;
    book.bookSubtitle = document.getElementById('mAuthor').value.trim();
    book.genre = document.getElementById('mGenre').value.trim();
    book.coverEmoji = _metaSelectedEmoji;
    book.color = _metaSelectedColor;
    book.coverImage = _metaCoverImage || '';
    book.isAudiobook = document.getElementById('mIsAudiobook').checked;
    book.duration = document.getElementById('mDuration').value.trim();
    book.totalPages = document.getElementById('mPages').value.trim();
    book.startDate = document.getElementById('mStartDate').value;
    book.endDate = document.getElementById('mEndDate').value;
    // Reconstruir chapterLabel de flatNotes si el título cambió
    book.flatNotes = deriveFlatNotes(book.blocks, book.bookTitle);
    if(currentBookIndex === _metaEditIndex) STATE = book;
    saveLibrary();
    closeBookMetaEditor();
    showToast('Libro actualizado ✓');
    if(!document.getElementById('libraryView').hidden) renderLibraryView();
    if(!document.getElementById('main').hidden) renderHeader('book');
  } catch(err){
    console.error('Error guardando metadatos:', err);
    showToast('No se pudo guardar: ' + err.message);
  }
}

/* ========================= TOAST ========================= */
let _toastTimer = null;
function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(()=> t.classList.remove('show'), 3000);
}

/* ========================= TEMA ========================= */
function setTheme(t){
  document.documentElement.setAttribute('data-theme', t);
  const icon = document.getElementById('themeIcon');
  if(t === 'dark'){
    icon.innerHTML = '<path d="M21 12.6A9 9 0 1 1 11.4 3a7 7 0 0 0 9.6 9.6z"/>';
  } else {
    icon.innerHTML = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>';
  }
}

/* ========================= WIRING DE EVENTOS ========================= */
document.getElementById('btnSearch').addEventListener('click', ()=>{
  const row = document.getElementById('searchRow');
  row.hidden = !row.hidden;
  if(!row.hidden) document.getElementById('searchInput').focus();
});
document.getElementById('searchInput').addEventListener('input', (e)=> applySearch(e.target.value));

document.getElementById('btnCards').addEventListener('click', openFlashcards);
document.getElementById('flashClose').addEventListener('click', closeFlashcards);
document.getElementById('flashOverlay').addEventListener('click', (e)=>{
  if(e.target.id === 'flashOverlay') closeFlashcards();
});
document.getElementById('flashPrev').addEventListener('click', ()=>flashStep(-1));
document.getElementById('flashNext').addEventListener('click', ()=>flashStep(1));
document.addEventListener('keydown', (e)=>{
  if(document.getElementById('flashOverlay').hidden) return;
  if(e.key === 'ArrowRight') flashStep(1);
  if(e.key === 'ArrowLeft') flashStep(-1);
  if(e.key === 'Escape') closeFlashcards();
});
(function(){
  let touchStartX = null;
  const card = document.getElementById('flashCardEl');
  card.addEventListener('touchstart', e=>{ touchStartX = e.changedTouches[0].clientX; });
  card.addEventListener('touchend', e=>{
    if(touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if(Math.abs(dx) > 40) flashStep(dx < 0 ? 1 : -1);
    touchStartX = null;
  });
})();

document.getElementById('btnExport').addEventListener('click', exportMarkdown);
document.getElementById('btnPdf').addEventListener('click', ()=> generateAndSavePDF(STATE));
document.getElementById('btnBack').addEventListener('click', showLibrary);

function showUploadPanel(){ document.getElementById('uploadPanel').hidden = false; document.getElementById('uploadPanel').scrollIntoView({behavior:'smooth', block:'start'}); }
document.getElementById('btnUpload').addEventListener('click', showUploadPanel);
document.getElementById('btnEmptyUpload').addEventListener('click', showUploadPanel);
document.getElementById('btnCancelUpload').addEventListener('click', ()=>{ document.getElementById('uploadPanel').hidden = true; });

// Input de la pantalla de bienvenida
document.getElementById('welcomeFileInput').addEventListener('change', (e)=>{
  handleFileList(e.target.files);
  e.target.value = '';
});

// Drop zone de bienvenida (destacar al arrastrar encima)
const welcomeDrop = document.getElementById('welcomeDropZone');
welcomeDrop.addEventListener('dragover', (e)=>{ e.preventDefault(); welcomeDrop.classList.add('drag-over'); });
welcomeDrop.addEventListener('dragleave', ()=> welcomeDrop.classList.remove('drag-over'));
welcomeDrop.addEventListener('drop', (e)=>{
  e.preventDefault(); welcomeDrop.classList.remove('drag-over');
  if(e.dataTransfer && e.dataTransfer.files) handleFileList(e.dataTransfer.files);
});
document.getElementById('btnCreateOwn').addEventListener('click', createOwnBook);
document.getElementById('btnCreateOwnLib').addEventListener('click', createOwnBook);
document.getElementById('btnAddMore').addEventListener('click', showUploadPanel);
document.getElementById('fileInput').addEventListener('change', (e)=>{
  handleFileList(e.target.files);
  e.target.value = '';
});
document.getElementById('btnProcess').addEventListener('click', ()=>{
  const text = document.getElementById('uploadText').value;
  const status = document.getElementById('uploadStatus');
  if(!text.trim()){ status.textContent = 'Pega el texto o elige un archivo primero.'; return; }
  const { added, emptyNames } = processNewFiles([{ name:'texto pegado', text }]);
  finishUpload(added, emptyNames);
});

/* Arrastrar y soltar archivos en cualquier parte de la página */
document.addEventListener('dragover', (e)=>{
  if(!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
  e.preventDefault();
  document.getElementById('dropOverlay').hidden = false;
});
document.addEventListener('dragleave', (e)=>{
  if(e.clientX <= 0 || e.clientY <= 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight){
    document.getElementById('dropOverlay').hidden = true;
  }
});
document.addEventListener('drop', (e)=>{
  e.preventDefault();
  document.getElementById('dropOverlay').hidden = true;
  if(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length){
    handleFileList(e.dataTransfer.files);
  }
});

document.getElementById('btnTheme').addEventListener('click', ()=>{
  const cur = document.documentElement.getAttribute('data-theme');
  setTheme(cur === 'dark' ? 'light' : 'dark');
});

/* Botón flotante de volver arriba — aparece al hacer scroll hacia abajo */
const scrollTopBtn = document.getElementById('btnScrollTop');
let _scrollTicking = false;
window.addEventListener('scroll', ()=>{
  if(_scrollTicking) return;
  _scrollTicking = true;
  requestAnimationFrame(()=>{
    scrollTopBtn.classList.toggle('show', window.scrollY > 420);
    _scrollTicking = false;
  });
}, { passive:true });
scrollTopBtn.addEventListener('click', ()=>{
  window.scrollTo({ top:0, behavior:'smooth' });
});

document.getElementById('btnEditBook').addEventListener('click', ()=>{
  if(currentBookIndex >= 0) openBookMetaEditor(currentBookIndex);
});

/* Editor de notas */
document.getElementById('edCancel').addEventListener('click', closeEditor);
document.getElementById('edSave').addEventListener('click', saveEditor);
document.getElementById('edDel').addEventListener('click', deleteEditorNote);

/* Editor de metadatos del libro */
document.getElementById('metaCancel').addEventListener('click', closeBookMetaEditor);
document.getElementById('metaSave').addEventListener('click', saveBookMetaEditor);

/* Hoja de copia manual */
document.getElementById('copySheetClose').addEventListener('click', closeCopySheet);
document.getElementById('copySheetCopyBtn').addEventListener('click', copyCopySheetText);

document.getElementById('mCoverFile').addEventListener('change', async (e)=>{
  const file = e.target.files[0];
  e.target.value = '';
  if(!file) return;
  try{
    showToast('Procesando imagen…');
    _metaCoverImage = await resizeImageFile(file);
    updateCoverPreview();
    document.querySelectorAll('.emoji-opt').forEach(o=>o.classList.remove('selected'));
  } catch(err){
    showToast('No se pudo cargar la imagen');
  }
});

document.getElementById('mCoverRemove').addEventListener('click', ()=>{
  _metaCoverImage = '';
  updateCoverPreview();
});

document.getElementById('mIsAudiobook').addEventListener('change', (e)=>{
  document.getElementById('audiobookFields').hidden = !e.target.checked;
  document.getElementById('pagesFields').hidden = e.target.checked;
});

/* ========================= PERSISTENCIA LOCAL ========================= */
const STORE_KEY = 'bookplayer_v2';

function deriveFlatNotes(blocks, defaultChapter){
  const flat = [];
  let chapter = defaultChapter || '';
  for(const b of blocks){
    if(b.type === 'chapterHeader') chapter = b.label;
    else if(b.type === 'dateGroup'){
      for(const n of b.notes){
        flat.push({ chapterLabel: chapter || defaultChapter, dateLabel: b.label, ts: n.ts, text: n.text });
      }
    }
  }
  return flat;
}

function saveLibrary(){
  try {
    const payload = JSON.stringify(LIBRARY.map(b =>({
      t: b.bookTitle, s: b.bookSubtitle||'',
      fd: b.firstDate ? b.firstDate.getTime() : null,
      ld: b.lastDate  ? b.lastDate.getTime()  : null,
      sk: b.sourceKindle||false, smc: b.sourceMyclippings||false, so: b.sourceOwn||false,
      g: b.genre||'', ce: b.coverEmoji||'', col: b.color||'', ci: b.coverImage||'',
      ab: b.isAudiobook||false, du: b.duration||'', tp: b.totalPages||'', sd: b.startDate||'', ed: b.endDate||'',
      bl: b.blocks
    })));
    localStorage.setItem(STORE_KEY, payload);
  } catch(e){
    showToast('⚠ Almacenamiento lleno — intenta con imágenes más chicas o menos libros');
  }
}

function loadLibrary(){
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return;
    const arr = JSON.parse(raw);
    LIBRARY = arr.map(d =>{
      const book = {
        bookTitle: d.t, bookSubtitle: d.s,
        firstDate:  d.fd ? new Date(d.fd) : null,
        lastDate:   d.ld ? new Date(d.ld) : null,
        sourceKindle: d.sk, sourceMyclippings: d.smc||false, sourceOwn: d.so||false,
        genre: d.g||'', coverEmoji: d.ce||'', color: d.col||'', coverImage: d.ci||'',
        isAudiobook: d.ab||false, duration: d.du||'', totalPages: d.tp||'', startDate: d.sd||'', endDate: d.ed||'',
        blocks: d.bl, flatNotes: []
      };
      book.flatNotes = deriveFlatNotes(book.blocks, book.bookTitle);
      return book;
    });
  } catch(e){ LIBRARY = []; }
}

function deleteBook(i){
  LIBRARY.splice(i, 1);
  saveLibrary();
  if(LIBRARY.length === 0){ showWelcome(); }
  else { showLibrary(); showToast('Libro eliminado'); }
}

/* ========================= INICIO ========================= */
setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
loadLibrary();
if(LIBRARY.length > 1)     { showLibrary(); }
else if(LIBRARY.length === 1){ openBook(0); }
else                         { showWelcome(); }
