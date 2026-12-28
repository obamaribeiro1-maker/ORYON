export interface MultiLangWord {
  id: string;
  pos: string;
  // Core meanings in each language (with regional variants where different)
  ptPT: string;
  ptBR?: string;
  enGB: string;
  enUS?: string;
  esES: string;
  es419?: string;
  frFR: string;
  frCA?: string;
  deDE: string;
  itIT: string;
  jaJP: string;
  jaRomaji: string;
  // Pronunciation hint for target display
  pronFr?: string;
  pronDe?: string;
  pronIt?: string;
  pronEn?: string;
  pronEs?: string;
  pronPt?: string;
  // Short real example in French, English, Spanish, Portuguese, German, Italian, Japanese
  exFr?: string;
  exEn?: string;
  exEs?: string;
  exPt?: string;
  exDe?: string;
  exIt?: string;
  exJa?: string;
  // Dictionary-only metadata (NEVER rendered in lessons/exercises!)
  synPt?: string[];
  antPt?: string[];
  synEn?: string[];
  antEn?: string[];
  synFr?: string[];
  antFr?: string[];
  synEs?: string[];
  antEs?: string[];
  meaningPt: string;
  meaningEn: string;
  variantNote?: string;
}

export interface UnitTemplate {
  unitNumber: number;
  title: string;
  description: string;
  themeColor: string;
  words: MultiLangWord[];
  // Simple communicative dialogue for Lesson 10 (target-independent keys translated cleanly)
  grammarTip: Record<string, string>;
}

export const UNITS_PART_A: UnitTemplate[] = [
  {
    unitNumber: 1,
    title: 'Primeiros passos',
    description: 'Palavras essenciais do dia a dia, saudações e respostas rápidas.',
    themeColor: '#7862C6',
    grammarTip: {
      pt: 'Começa por memorizar o som e o significado de cada palavra antes de formar frases.',
      fr: 'Em francês, "bonjour" usa-se durante o dia e "bonsoir" ao final da tarde e à noite.',
      en: 'Em inglês, "please" pode aparecer tanto no início como no fim da frase.',
      es: 'Em espanhol, as perguntas levam ponto de interrogação invertido (¿) no início.',
      de: 'Em alemão, todos os substantivos começam sempre com letra maiúscula.',
      it: 'Em italiano, "ciao" serve tanto para cumprimentar como para despedir-se de forma informal.',
      ja: 'Em japonês, as expressões de cortesia mudam consoante o momento do dia.',
    },
    words: [
      {
        id: 'u1_hello', pos: 'interjeição',
        ptPT: 'olá', enGB: 'hello', esES: 'hola', frFR: 'bonjour', frCA: 'allô / bonjour', deDE: 'hallo', itIT: 'ciao', jaJP: 'こんにちは', jaRomaji: 'konnichiwa',
        pronFr: 'bon-JUR', pronDe: 'HÁ-lo', pronIt: 'TCHAU', pronEn: 'hê-LÔU', pronEs: 'Ô-la', pronPt: 'o-LÁ',
        exFr: 'Bonjour, comment allez-vous ?', exEn: 'Hello, how are you?', exEs: 'Hola, ¿cómo estás?', exPt: 'Olá, como estás?', exDe: 'Hallo, wie geht es dir?', exIt: 'Ciao, come stai?', exJa: 'こんにちは、お元気ですか？',
        synPt: ['oi', 'boas', 'salve'], antPt: ['adeus', 'tchau'],
        synEn: ['hi', 'greetings'], antEn: ['goodbye', 'farewell'],
        synFr: ['salut', 'bonsoir'], antFr: ['au revoir', 'adieu'],
        synEs: ['buenas', 'saludos'], antEs: ['adiós'],
        meaningPt: 'Saudação usada ao encontrar ou iniciar conversa com alguém.',
        meaningEn: 'Greeting used when meeting or addressing someone.',
        variantNote: 'No francês canadiano (fr-CA), "allô" também é muito comum presencialmente.',
      },
      {
        id: 'u1_thanks', pos: 'interjeição',
        ptPT: 'obrigado', enGB: 'thank you', esES: 'gracias', frFR: 'merci', deDE: 'danke', itIT: 'grazie', jaJP: 'ありがとう', jaRomaji: 'arigatou',
        pronFr: 'mér-SI', pronDe: 'DÂN-ke', pronIt: 'GRÁ-tzi-e', pronEn: 'THÊNK iu', pronEs: 'GRÁ-sias', pronPt: 'o-bri-GÁ-du',
        exFr: 'Merci beaucoup !', exEn: 'Thank you very much!', exEs: '¡Muchas gracias!', exPt: 'Muito obrigado!', exDe: 'Vielen Dank!', exIt: 'Grazie mille!', exJa: 'ありがとうございます。',
        synPt: ['agradecido', 'bem-haja'], antPt: ['ingrato'],
        synEn: ['thanks', 'much obliged'], antEn: ['ungrateful'],
        synFr: ['je vous remercie'], antFr: [],
        synEs: ['muchas gracias'], antEs: [],
        meaningPt: 'Expressão de gratidão por um favor, ajuda ou atenção.',
        meaningEn: 'Expression of gratitude for a favor or kindness.',
      },
      {
        id: 'u1_please', pos: 'expressão',
        ptPT: 'por favor', enGB: 'please', esES: 'por favor', frFR: "s'il vous plaît", deDE: 'bitte', itIT: 'per favore', jaJP: 'お願いします', jaRomaji: 'onegaishimasu',
        pronFr: 'sil vu PLÉ', pronDe: 'BÍ-te', pronIt: 'pér fa-VÔ-re', pronEn: 'PLIZ', pronEs: 'por fa-VOR', pronPt: 'pur fa-VOR',
        exFr: "Un café, s'il vous plaît.", exEn: 'A coffee, please.', exEs: 'Un café, por favor.', exPt: 'Um café, por favor.', exDe: 'Einen Kaffee, bitte.', exIt: 'Un caffè, per favore.', exJa: 'コーヒーをお願いします。',
        synPt: ['se faz favor'], antPt: [],
        synEn: ['kindly'], antEn: [],
        synFr: ["s'il te plaît"], antFr: [],
        synEs: ['haz el favor'], antEs: [],
        meaningPt: 'Fórmula de cortesia usada ao pedir algo.',
        meaningEn: 'Polite word used when making a request.',
      },
      {
        id: 'u1_yes', pos: 'advérbio',
        ptPT: 'sim', enGB: 'yes', esES: 'sí', frFR: 'oui', deDE: 'ja', itIT: 'sì', jaJP: 'はい', jaRomaji: 'hai',
        pronFr: 'UI', pronDe: 'IÁ', pronIt: 'SI', pronEn: 'IÉS', pronEs: 'SI', pronPt: 'SIM',
        exFr: "Oui, c'est exact.", exEn: 'Yes, that is correct.', exEs: 'Sí, es correcto.', exPt: 'Sim, está correto.', exDe: 'Ja, das stimmt.', exIt: 'Sì, esatto.', exJa: 'はい、そうです。',
        synPt: ['claro', 'certamente'], antPt: ['não'],
        synEn: ['yeah', 'certainly'], antEn: ['no'],
        synFr: ['ouais', 'bien sûr'], antFr: ['non'],
        synEs: ['claro', 'por supuesto'], antEs: ['no'],
        meaningPt: 'Palavra usada para afirmar ou concordar.',
        meaningEn: 'Word used to give an affirmative response.',
      },
      {
        id: 'u1_no', pos: 'advérbio',
        ptPT: 'não', enGB: 'no', esES: 'no', frFR: 'non', deDE: 'nein', itIT: 'no', jaJP: 'いいえ', jaRomaji: 'iie',
        pronFr: 'NÔN', pronDe: 'NÁIN', pronIt: 'NÓ', pronEn: 'NÔU', pronEs: 'NO', pronPt: 'NÃU',
        exFr: 'Non, merci.', exEn: 'No, thank you.', exEs: 'No, gracias.', exPt: 'Não, obrigado.', exDe: 'Nein, danke.', exIt: 'No, grazie.', exJa: 'いいえ、違います。',
        synPt: ['nunca', 'negativo'], antPt: ['sim'],
        synEn: ['nope', 'never'], antEn: ['yes'],
        synFr: ['jamais'], antFr: ['oui'],
        synEs: ['nunca'], antEs: ['sí'],
        meaningPt: 'Palavra usada para negar ou recusar.',
        meaningEn: 'Word used to give a negative response.',
      },
      {
        id: 'u1_water', pos: 'substantivo',
        ptPT: 'água', enGB: 'water', esES: 'agua', frFR: 'eau', deDE: 'Wasser', itIT: 'acqua', jaJP: '水', jaRomaji: 'mizu',
        pronFr: 'Ô', pronDe: 'VÁ-ssêr', pronIt: 'Á-kua', pronEn: 'UÓ-têr', pronEs: 'Á-gua', pronPt: 'Á-gua',
        exFr: "Je bois de l'eau.", exEn: 'I drink water.', exEs: 'Bebo agua.', exPt: 'Eu bebo água.', exDe: 'Ich trinke Wasser.', exIt: 'Bevo acqua.', exJa: '水を飲みます。',
        synPt: ['líquido'], antPt: ['fogo'],
        synEn: ['H2O', 'aqua'], antEn: ['fire'],
        synFr: ['boisson'], antFr: [],
        synEs: ['líquido'], antEs: [],
        meaningPt: 'Líquido essencial, transparente e sem sabor.',
        meaningEn: 'Clear, essential liquid for life.',
      },
      {
        id: 'u1_house', pos: 'substantivo',
        ptPT: 'casa', enGB: 'house', esES: 'casa', frFR: 'maison', deDE: 'Haus', itIT: 'casa', jaJP: '家', jaRomaji: 'ie',
        pronFr: 'mê-ZÔN', pronDe: 'HÁUS', pronIt: 'CÁ-za', pronEn: 'HÁUS', pronEs: 'CÁ-sa', pronPt: 'CÁ-za',
        exFr: 'Ma maison est grande.', exEn: 'My house is big.', exEs: 'Mi casa es grande.', exPt: 'A minha casa é grande.', exDe: 'Mein Haus ist groß.', exIt: 'La mia casa è grande.', exJa: '私の家は大きいです。',
        synPt: ['lar', 'moradia', 'habitação'], antPt: ['rua'],
        synEn: ['home', 'residence'], antEn: ['outdoors'],
        synFr: ['foyer', 'logement'], antFr: ['rue'],
        synEs: ['hogar', 'vivienda'], antEs: [],
        meaningPt: 'Edifício onde as pessoas habitam.',
        meaningEn: 'Building used as a human dwelling.',
      },
      {
        id: 'u1_book', pos: 'substantivo',
        ptPT: 'livro', enGB: 'book', esES: 'libro', frFR: 'livre', deDE: 'Buch', itIT: 'libro', jaJP: '本', jaRomaji: 'hon',
        pronFr: 'LÍ-vrê', pronDe: 'BÚRR', pronIt: 'LÍ-bro', pronEn: 'BÚK', pronEs: 'LÍ-bro', pronPt: 'LÍ-vru',
        exFr: 'Je lis un livre.', exEn: 'I read a book.', exEs: 'Leo un libro.', exPt: 'Eu leio um livro.', exDe: 'Ich lese ein Buch.', exIt: 'Leggo un libro.', exJa: '本を読みます。',
        synPt: ['obra', 'volume'], antPt: [],
        synEn: ['volume', 'novel'], antEn: [],
        synFr: ['ouvrage', 'tome'], antFr: [],
        synEs: ['obra', 'ejemplar'], antEs: [],
        meaningPt: 'Conjunto de páginas escritas ou impressas reunidas numa capa.',
        meaningEn: 'Written or printed work bound together.',
      },
      {
        id: 'u1_goodbye', pos: 'interjeição',
        ptPT: 'adeus', enGB: 'goodbye', esES: 'adiós', frFR: 'au revoir', deDE: 'auf Wiedersehen', itIT: 'arrivederci', jaJP: 'さようなら', jaRomaji: 'sayounara',
        pronFr: 'ô rê-VUÁR', pronDe: 'auf VÍ-dêr-zê-ên', pronIt: 'a-ri-ve-DÉR-tchi', pronEn: 'gud-BÁI', pronEs: 'a-DIÓS', pronPt: 'a-DÊUS',
        exFr: 'Au revoir et à demain !', exEn: 'Goodbye and see you tomorrow!', exEs: '¡Adiós y hasta mañana!', exPt: 'Adeus e até amanhã!', exDe: 'Auf Wiedersehen und bis morgen!', exIt: 'Arrivederci e a domani!', exJa: 'さようなら、また明日！',
        synPt: ['até logo', 'chao'], antPt: ['olá'],
        synEn: ['bye', 'farewell'], antEn: ['hello'],
        synFr: ['salut', 'à bientôt'], antFr: ['bonjour'],
        synEs: ['hasta luego', 'chao'], antEs: ['hola'],
        meaningPt: 'Saudação usada ao despedir-se de alguém.',
        meaningEn: 'Expression used when parting or leaving.',
      },
      {
        id: 'u1_excuse', pos: 'expressão',
        ptPT: 'desculpe', enGB: 'excuse me', esES: 'disculpa', frFR: 'excusez-moi', deDE: 'Entschuldigung', itIT: 'mi scusi', jaJP: 'すみません', jaRomaji: 'sumimasen',
        pronFr: 'eks-kü-zê-MUÁ', pronDe: 'ênt-CHÚL-di-gung', pronIt: 'mi SKÚ-zi', pronEn: 'iks-KIÚZ mi', pronEs: 'dis-CÚL-pa', pronPt: 'dix-CÚL-pê',
        exFr: "Excusez-moi, où est la gare ?", exEn: 'Excuse me, where is the station?', exEs: 'Disculpa, ¿dónde está la estación?', exPt: 'Desculpe, onde fica a estação?', exDe: 'Entschuldigung, wo ist der Bahnhof?', exIt: 'Mi scusi, dov’è la stazione?', exJa: 'すみません、駅はどこですか？',
        synPt: ['com licença', 'perdão'], antPt: [],
        synEn: ['pardon me', 'sorry'], antEn: [],
        synFr: ['pardon'], antFr: [],
        synEs: ['perdón', 'con permiso'], antEs: [],
        meaningPt: 'Fórmula usada para chamar atenção com educação ou pedir desculpa.',
        meaningEn: 'Polite phrase to get attention or apologize lightly.',
      },
    ],
  },
  {
    unitNumber: 2,
    title: 'Cumprimentos e apresentações',
    description: 'Apresentar-se, perguntar como alguém está e dizer de onde vens.',
    themeColor: '#5B76D6',
    grammarTip: {
      pt: 'Combina cumprimentos com o verbo "ser" ou "chamar-se" para criar apresentações naturais.',
      fr: 'Usa "Je m’appelle…" para dizer o teu nome e "J’habite à…" para a tua cidade.',
      en: 'Em inglês, usa "I am" ou a contração "I’m" para apresentações naturais.',
      es: 'Usa "Me llamo…" para dizer o teu nome e "Soy de…" para a origem.',
      de: 'Em alemão, "Ich heiße…" significa "Eu chamo-me…".',
      it: 'Em italiano, usa "Mi chiamo…" e "Sono di…" para te apresentares.',
      ja: 'Em japonês, coloca o nome seguido de "です" (desu).',
    },
    words: [
      { id: 'u2_morning', pos: 'expressão', ptPT: 'bom dia', enGB: 'good morning', esES: 'buenos días', frFR: 'bonjour (matin)', deDE: 'guten Morgen', itIT: 'buongiorno', jaJP: 'おはよう', jaRomaji: 'ohayou', meaningPt: 'Saudação usada durante a manhã.', meaningEn: 'Morning greeting.', exFr: 'Bonjour, bien dormi ?', exEn: 'Good morning, did you sleep well?', exEs: 'Buenos días, ¿qué tal?', exPt: 'Bom dia, dormiste bem?' },
      { id: 'u2_evening', pos: 'expressão', ptPT: 'boa noite', enGB: 'good evening', esES: 'buenas noches', frFR: 'bonsoir', deDE: 'guten Abend', itIT: 'buonasera', jaJP: 'こんばんは', jaRomaji: 'konbanwa', meaningPt: 'Saudação usada ao anoitecer ou à noite.', meaningEn: 'Evening greeting.', exFr: 'Bonsoir à tous.', exEn: 'Good evening everyone.', exEs: 'Buenas noches a todos.', exPt: 'Boa noite a todos.' },
      { id: 'u2_name', pos: 'substantivo', ptPT: 'nome', enGB: 'name', esES: 'nombre', frFR: 'nom', deDE: 'Name', itIT: 'nome', jaJP: '名前', jaRomaji: 'namae', meaningPt: 'Palavra que identifica uma pessoa.', meaningEn: 'Word by which a person is known.', exFr: 'Quel est votre nom ?', exEn: 'What is your name?', exEs: '¿Cuál es tu nombre?', exPt: 'Qual é o teu nome?', synPt: ['chamamento'], synEn: ['title'] },
      { id: 'u2_friend', pos: 'substantivo', ptPT: 'amigo', enGB: 'friend', esES: 'amigo', frFR: 'ami', deDE: 'Freund', itIT: 'amico', jaJP: '友達', jaRomaji: 'tomodachi', meaningPt: 'Pessoa com quem se mantém laço de amizade.', meaningEn: 'Person with whom one has a bond of affection.', synPt: ['companheiro', 'camarada'], antPt: ['inimigo'], synEn: ['companion', 'pal'], antEn: ['enemy'] },
      { id: 'u2_country', pos: 'substantivo', ptPT: 'país', enGB: 'country', esES: 'país', frFR: 'pays', deDE: 'Land', itIT: 'paese', jaJP: '国', jaRomaji: 'kuni', meaningPt: 'Nação ou território com fronteiras próprias.', meaningEn: 'A nation with its own government and territory.', synPt: ['nação', 'estado'], synEn: ['nation', 'state'] },
      { id: 'u2_city', pos: 'substantivo', ptPT: 'cidade', enGB: 'city', esES: 'ciudad', frFR: 'ville', deDE: 'Stadt', itIT: 'città', jaJP: '都市', jaRomaji: 'toshi', meaningPt: 'Grande centro urbano com serviços e população.', meaningEn: 'Large urban settlement.', synPt: ['urbe', 'metrópole'], antPt: ['aldeia'], synEn: ['town', 'metropolis'], antEn: ['village'] },
      { id: 'u2_language', pos: 'substantivo', ptPT: 'idioma', enGB: 'language', esES: 'idioma', frFR: 'langue', deDE: 'Sprache', itIT: 'lingua', jaJP: '言語', jaRomaji: 'gengo', meaningPt: 'Sistema de comunicação falado ou escrito por uma comunidade.', meaningEn: 'System of human communication.', synPt: ['língua'], synEn: ['tongue', 'speech'] },
      { id: 'u2_welcome', pos: 'interjeição', ptPT: 'bem-vindo', enGB: 'welcome', esES: 'bienvenido', frFR: 'bienvenue', deDE: 'willkommen', itIT: 'benvenuto', jaJP: 'ようこそ', jaRomaji: 'youkoso', meaningPt: 'Saudação calorosa a quem chega.', meaningEn: 'Greeting to someone arriving.' },
      { id: 'u2_nice_meet', pos: 'expressão', ptPT: 'muito prazer', enGB: 'nice to meet you', esES: 'mucho gusto', frFR: 'enchanté', deDE: 'freut mich', itIT: 'piacere', jaJP: 'はじめまして', jaRomaji: 'hajimemashite', meaningPt: 'Expressão usada ao conhecer alguém pela primeira vez.', meaningEn: 'Phrase used when meeting someone for the first time.' },
      { id: 'u2_how_are', pos: 'expressão', ptPT: 'como estás?', enGB: 'how are you?', esES: '¿cómo estás?', frFR: 'comment ça va ?', deDE: 'wie geht es dir?', itIT: 'come stai?', jaJP: 'お元気ですか', jaRomaji: 'ogenki desu ka', meaningPt: 'Pergunta educada sobre o bem-estar de alguém.', meaningEn: 'Polite question asking about someone’s wellbeing.' },
    ],
  },
  {
    unitNumber: 3,
    title: 'Família e pessoas',
    description: 'Membros da família, relações pessoais e adjetivos básicos.',
    themeColor: '#9C6ADE',
    grammarTip: {
      pt: 'Os possessivos concordam com a coisa possuída ou com o possuidor conforme o idioma.',
      fr: 'Usa "mon" (masculino), "ma" (feminino) e "mes" (plural) para dizer "meu/minha/meus".',
      en: 'Em inglês, "my" e "your" não mudam entre masculino, feminino ou plural.',
      es: 'Usa "mi" (singular) e "mis" (plural) antes do substantivo.',
      de: 'Em alemão, "mein" (masc./neutro) e "meine" (fem./plural).',
      it: 'Em italiano, coloca-se o artigo antes do possessivo em vários contextos.',
      ja: 'Os termos familiares em japonês mudam quando falas da tua própria família vs a de outros.',
    },
    words: [
      { id: 'u3_mother', pos: 'substantivo', ptPT: 'mãe', enGB: 'mother', esES: 'madre', frFR: 'mère', deDE: 'Mutter', itIT: 'madre', jaJP: '母', jaRomaji: 'haha', meaningPt: 'Mulher que tem ou cria um filho.', meaningEn: 'Female parent.', synPt: ['mamã'], antPt: ['pai'] },
      { id: 'u3_father', pos: 'substantivo', ptPT: 'pai', enGB: 'father', esES: 'padre', frFR: 'père', deDE: 'Vater', itIT: 'padre', jaJP: '父', jaRomaji: 'chichi', meaningPt: 'Homem que tem ou cria um filho.', meaningEn: 'Male parent.', synPt: ['papá'], antPt: ['mãe'] },
      { id: 'u3_sister', pos: 'substantivo', ptPT: 'irmã', enGB: 'sister', esES: 'hermana', frFR: 'sœur', deDE: 'Schwester', itIT: 'sorella', jaJP: '姉妹', jaRomaji: 'shimai', meaningPt: 'Filha dos mesmos pais.', meaningEn: 'Female sibling.', antPt: ['irmão'] },
      { id: 'u3_brother', pos: 'substantivo', ptPT: 'irmão', enGB: 'brother', esES: 'hermano', frFR: 'frère', deDE: 'Bruder', itIT: 'fratello', jaJP: '兄弟', jaRomaji: 'kyoudai', meaningPt: 'Filho dos mesmos pais.', meaningEn: 'Male sibling.', antPt: ['irmã'] },
      { id: 'u3_family', pos: 'substantivo', ptPT: 'família', enGB: 'family', esES: 'familia', frFR: 'famille', deDE: 'Familie', itIT: 'famiglia', jaJP: '家族', jaRomaji: 'kazoku', meaningPt: 'Conjunto de pessoas unidas por parentesco ou afeto.', meaningEn: 'Group of related people.' },
      { id: 'u3_child', pos: 'substantivo', ptPT: 'criança', enGB: 'child', esES: 'niño', frFR: 'enfant', deDE: 'Kind', itIT: 'bambino', jaJP: '子ども', jaRomaji: 'kodomo', meaningPt: 'Ser humano em idade infantil.', meaningEn: 'Young human being.', antPt: ['adulto'], antEn: ['adult'] },
      { id: 'u3_woman', pos: 'substantivo', ptPT: 'mulher', enGB: 'woman', esES: 'mujer', frFR: 'femme', deDE: 'Frau', itIT: 'donna', jaJP: '女性', jaRomaji: 'josei', meaningPt: 'Ser humano adulto do sexo feminino.', meaningEn: 'Adult female person.', antPt: ['homem'], antEn: ['man'] },
      { id: 'u3_man', pos: 'substantivo', ptPT: 'homem', enGB: 'man', esES: 'hombre', frFR: 'homme', deDE: 'Mann', itIT: 'uomo', jaJP: '男性', jaRomaji: 'dansei', meaningPt: 'Ser humano adulto do sexo masculino.', meaningEn: 'Adult male person.', antPt: ['mulher'], antEn: ['woman'] },
      { id: 'u3_grandmother', pos: 'substantivo', ptPT: 'avó', enGB: 'grandmother', esES: 'abuela', frFR: 'grand-mère', deDE: 'Großmutter', itIT: 'nonna', jaJP: '祖母', jaRomaji: 'sobo', meaningPt: 'Mãe do pai ou da mãe.', meaningEn: 'Mother of a parent.' },
      { id: 'u3_grandfather', pos: 'substantivo', ptPT: 'avô', enGB: 'grandfather', esES: 'abuelo', frFR: 'grand-père', deDE: 'Großvater', itIT: 'nonno', jaJP: '祖父', jaRomaji: 'sofu', meaningPt: 'Pai do pai ou da mãe.', meaningEn: 'Father of a parent.' },
    ],
  },
  {
    unitNumber: 4,
    title: 'Números e idades',
    description: 'Contar de um a dez, dizer a idade e quantidades simples.',
    themeColor: '#3B9EA8',
    grammarTip: {
      pt: 'Atenção: em línguas românicas diz-se "ter X anos", mas em inglês e alemão diz-se "ser X anos velho".',
      fr: 'Em francês diz-se "J’ai vingt ans" (literalmente: tenho vinte anos).',
      en: 'Em inglês usa-se "I am twenty years old", nunca "I have twenty years".',
      es: 'Em espanhol diz-se "Tengo veinte años".',
      de: 'Em alemão diz-se "Ich bin zwanzig Jahre alt".',
      it: 'Em italiano diz-se "Ho venti anni".',
      ja: 'Os números em japonês usam contadores como "歳" (sai) para idade.',
    },
    words: [
      { id: 'u4_one', pos: 'numeral', ptPT: 'um', enGB: 'one', esES: 'uno', frFR: 'un', deDE: 'eins', itIT: 'uno', jaJP: '一', jaRomaji: 'ichi', meaningPt: 'Número 1; unidade única.', meaningEn: 'The number 1.' },
      { id: 'u4_two', pos: 'numeral', ptPT: 'dois', enGB: 'two', esES: 'dos', frFR: 'deux', deDE: 'zwei', itIT: 'due', jaJP: '二', jaRomaji: 'ni', meaningPt: 'Número 2.', meaningEn: 'The number 2.' },
      { id: 'u4_three', pos: 'numeral', ptPT: 'três', enGB: 'three', esES: 'tres', frFR: 'trois', deDE: 'drei', itIT: 'tre', jaJP: '三', jaRomaji: 'san', meaningPt: 'Número 3.', meaningEn: 'The number 3.' },
      { id: 'u4_four', pos: 'numeral', ptPT: 'quatro', enGB: 'four', esES: 'cuatro', frFR: 'quatre', deDE: 'vier', itIT: 'quattro', jaJP: '四', jaRomaji: 'yon', meaningPt: 'Número 4.', meaningEn: 'The number 4.' },
      { id: 'u4_five', pos: 'numeral', ptPT: 'cinco', enGB: 'five', esES: 'cinco', frFR: 'cinq', deDE: 'fünf', itIT: 'cinque', jaJP: '五', jaRomaji: 'go', meaningPt: 'Número 5.', meaningEn: 'The number 5.' },
      { id: 'u4_ten', pos: 'numeral', ptPT: 'dez', enGB: 'ten', esES: 'diez', frFR: 'dix', deDE: 'zehn', itIT: 'dieci', jaJP: '十', jaRomaji: 'juu', meaningPt: 'Número 10.', meaningEn: 'The number 10.' },
      { id: 'u4_twenty', pos: 'numeral', ptPT: 'vinte', enGB: 'twenty', esES: 'veinte', frFR: 'vingt', deDE: 'zwanzig', itIT: 'venti', jaJP: '二十', jaRomaji: 'nijuu', meaningPt: 'Número 20.', meaningEn: 'The number 20.' },
      { id: 'u4_year', pos: 'substantivo', ptPT: 'ano', enGB: 'year', esES: 'año', frFR: 'an', deDE: 'Jahr', itIT: 'anno', jaJP: '年', jaRomaji: 'toshi', meaningPt: 'Período de doze meses.', meaningEn: 'Period of twelve months.' },
      { id: 'u4_age', pos: 'substantivo', ptPT: 'idade', enGB: 'age', esES: 'edad', frFR: 'âge', deDE: 'Alter', itIT: 'età', jaJP: '年齢', jaRomaji: 'nenrei', meaningPt: 'Tempo vivido por uma pessoa.', meaningEn: 'Length of time someone has lived.' },
      { id: 'u4_number', pos: 'substantivo', ptPT: 'número', enGB: 'number', esES: 'número', frFR: 'numéro', deDE: 'Nummer', itIT: 'numero', jaJP: '番号', jaRomaji: 'bangou', meaningPt: 'Símbolo ou valor que indica quantidade ou posição.', meaningEn: 'Symbol representing a quantity or position.' },
    ],
  },
  {
    unitNumber: 5,
    title: 'Objetos e lugares',
    description: 'Vocabulário prático de objetos pessoais e espaços comuns.',
    themeColor: '#4A89C7',
    grammarTip: {
      pt: 'Repara nas diferenças regionais: telemóvel (pt-PT) vs celular (pt-BR), mobile vs cell phone.',
      fr: 'Em francês, "portable" significa telemóvel em França, enquanto no Quebeque se usa "cellulaire".',
      en: 'Em inglês britânico usa-se "colour" e "flat"; no americano "color" e "apartment".',
      es: 'Em Espanha diz-se "ordenador" e "móvil"; na América Latina "computadora" e "celular".',
      de: 'Memoriza sempre o artigo junto ao objeto: das Buch, der Tisch, die Tasche.',
      it: 'Os nomes terminados em -o são geralmente masculinos e em -a femininos.',
      ja: 'Usa "ここ" (koko - aqui) e "そこ" (soko - aí) para indicar lugares.',
    },
    words: [
      { id: 'u5_phone', pos: 'substantivo', ptPT: 'telemóvel', ptBR: 'celular', enGB: 'mobile phone', enUS: 'cell phone', esES: 'móvil', es419: 'celular', frFR: 'téléphone portable', frCA: 'cellulaire', deDE: 'Handy', itIT: 'cellulare', jaJP: '携帯電話', jaRomaji: 'keitai denwa', meaningPt: 'Dispositivo portátil de comunicação.', meaningEn: 'Portable telephone device.', variantNote: 'pt-PT: telemóvel · pt-BR: celular · fr-CA: cellulaire · es-419: celular' },
      { id: 'u5_computer', pos: 'substantivo', ptPT: 'computador', enGB: 'computer', esES: 'ordenador', es419: 'computadora', frFR: 'ordinateur', deDE: 'Computer', itIT: 'computer', jaJP: 'パソコン', jaRomaji: 'pasokon', meaningPt: 'Máquina eletrónica usada para processar informação.', meaningEn: 'Electronic device for processing data.', variantNote: 'es-ES: ordenador · es-419: computadora' },
      { id: 'u5_table', pos: 'substantivo', ptPT: 'mesa', enGB: 'table', esES: 'mesa', frFR: 'table', deDE: 'Tisch', itIT: 'tavolo', jaJP: 'テーブル', jaRomaji: 'teeburu', meaningPt: 'Móvel com tampo plano apoiado em pernas.', meaningEn: 'Flat-topped piece of furniture.' },
      { id: 'u5_chair', pos: 'substantivo', ptPT: 'cadeira', enGB: 'chair', esES: 'silla', frFR: 'chaise', deDE: 'Stuhl', itIT: 'sedia', jaJP: '椅子', jaRomaji: 'isu', meaningPt: 'Assento individual com encosto.', meaningEn: 'Seat for one person with a back.' },
      { id: 'u5_key', pos: 'substantivo', ptPT: 'chave', enGB: 'key', esES: 'llave', frFR: 'clé', deDE: 'Schlüssel', itIT: 'chiave', jaJP: '鍵', jaRomaji: 'kagi', meaningPt: 'Objeto usado para abrir ou trancar fechaduras.', meaningEn: 'Tool used to unlock or lock doors.' },
      { id: 'u5_bag', pos: 'substantivo', ptPT: 'saco', ptBR: 'bolsa', enGB: 'bag', esES: 'bolsa', frFR: 'sac', deDE: 'Tasche', itIT: 'borsa', jaJP: 'かばん', jaRomaji: 'kaban', meaningPt: 'Recipiente flexível para transportar objetos.', meaningEn: 'Container used for carrying things.' },
      { id: 'u5_pen', pos: 'substantivo', ptPT: 'caneta', enGB: 'pen', esES: 'bolígrafo', frFR: 'stylo', deDE: 'Stift', itIT: 'penna', jaJP: 'ペン', jaRomaji: 'pen', meaningPt: 'Instrumento para escrever com tinta.', meaningEn: 'Instrument for writing with ink.' },
      { id: 'u5_street', pos: 'substantivo', ptPT: 'rua', enGB: 'street', esES: 'calle', frFR: 'rue', deDE: 'Straße', itIT: 'strada', jaJP: '通り', jaRomaji: 'toori', meaningPt: 'Via pública urbana com edifícios.', meaningEn: 'Public road in a city or town.' },
      { id: 'u5_park', pos: 'substantivo', ptPT: 'parque', enGB: 'park', esES: 'parque', frFR: 'parc', deDE: 'Park', itIT: 'parco', jaJP: '公園', jaRomaji: 'kouen', meaningPt: 'Área verde pública para lazer.', meaningEn: 'Public green area for recreation.' },
      { id: 'u5_shop', pos: 'substantivo', ptPT: 'loja', enGB: 'shop', enUS: 'store', esES: 'tienda', frFR: 'magasin', deDE: 'Geschäft', itIT: 'negozio', jaJP: '店', jaRomaji: 'mise', meaningPt: 'Estabelecimento onde se vendem produtos.', meaningEn: 'Place where goods are sold.', variantNote: 'en-GB: shop · en-US: store' },
    ],
  },
  {
    unitNumber: 6,
    title: 'Rotina diária',
    description: 'Verbos e hábitos do quotidiano desde acordar até dormir.',
    themeColor: '#7A5DC7',
    grammarTip: {
      pt: 'Aprende os verbos essenciais no presente simples para descreveres um dia típico.',
      fr: 'Os verbos terminados em -er (parler, manger) seguem um padrão regular no presente.',
      en: 'Na 3.ª pessoa do singular em inglês (he/she/it) adiciona-se -s ao verbo.',
      es: 'Em espanhol, "levantarse" e "ducharse" são verbos reflexos.',
      de: 'Em alemão, o verbo conjugado ocupa sempre a 2.ª posição na frase declarativa.',
      it: 'O presente em italiano serve para hábitos atuais e ações no momento.',
      ja: 'Os verbos em japonês aparecem sempre no final da frase.',
    },
    words: [
      { id: 'u6_wake', pos: 'verbo', ptPT: 'acordar', enGB: 'wake up', esES: 'despertar', frFR: 'se réveiller', deDE: 'aufwachen', itIT: 'svegliarsi', jaJP: '起きる', jaRomaji: 'okiru', meaningPt: 'Deixar de dormir.', meaningEn: 'Stop sleeping.', antPt: ['dormir'], antEn: ['sleep'] },
      { id: 'u6_eat', pos: 'verbo', ptPT: 'comer', enGB: 'eat', esES: 'comer', frFR: 'manger', deDE: 'essen', itIT: 'mangiare', jaJP: '食べる', jaRomaji: 'taberu', meaningPt: 'Ingerir alimentos.', meaningEn: 'Consume food.' },
      { id: 'u6_drink', pos: 'verbo', ptPT: 'beber', enGB: 'drink', esES: 'beber', frFR: 'boire', deDE: 'trinken', itIT: 'bere', jaJP: '飲む', jaRomaji: 'nomu', meaningPt: 'Ingerir líquidos.', meaningEn: 'Consume a liquid.' },
      { id: 'u6_work', pos: 'verbo', ptPT: 'trabalhar', enGB: 'work', esES: 'trabajar', frFR: 'travailler', deDE: 'arbeiten', itIT: 'lavorare', jaJP: '働く', jaRomaji: 'hataraku', meaningPt: 'Exercer uma atividade ou profissão.', meaningEn: 'Perform a job or task.', antPt: ['descansar'], antEn: ['rest'] },
      { id: 'u6_study', pos: 'verbo', ptPT: 'estudar', enGB: 'study', esES: 'estudiar', frFR: 'étudier', deDE: 'lernen', itIT: 'studiare', jaJP: '勉強する', jaRomaji: 'benkyou suru', meaningPt: 'Dedicar tempo a aprender um assunto.', meaningEn: 'Devote time to learning.' },
      { id: 'u6_read', pos: 'verbo', ptPT: 'ler', enGB: 'read', esES: 'leer', frFR: 'lire', deDE: 'lesen', itIT: 'leggere', jaJP: '読む', jaRomaji: 'yomu', meaningPt: 'Interpretar palavras escritas.', meaningEn: 'Look at and understand written words.' },
      { id: 'u6_write', pos: 'verbo', ptPT: 'escrever', enGB: 'write', esES: 'escribir', frFR: 'écrire', deDE: 'schreiben', itIT: 'scrivere', jaJP: '書く', jaRomaji: 'kaku', meaningPt: 'Registar palavras ou ideias por escrito.', meaningEn: 'Mark letters or words on a surface.' },
      { id: 'u6_walk', pos: 'verbo', ptPT: 'caminhar', enGB: 'walk', esES: 'caminar', frFR: 'marcher', deDE: 'gehen', itIT: 'camminare', jaJP: '歩く', jaRomaji: 'aruku', meaningPt: 'Deslocar-se a pé.', meaningEn: 'Move on foot.', synPt: ['andar'], antPt: ['parar'], synEn: ['stroll'], antEn: ['stop'] },
      { id: 'u6_sleep', pos: 'verbo', ptPT: 'dormir', enGB: 'sleep', esES: 'dormir', frFR: 'dormir', deDE: 'schlafen', itIT: 'dormire', jaJP: '寝る', jaRomaji: 'neru', meaningPt: 'Repousar em estado de sono.', meaningEn: 'Rest in a state of sleep.', antPt: ['acordar'], antEn: ['wake'] },
      { id: 'u6_speak', pos: 'verbo', ptPT: 'falar', enGB: 'speak', esES: 'hablar', frFR: 'parler', deDE: 'sprechen', itIT: 'parlare', jaJP: '話す', jaRomaji: 'hanasu', meaningPt: 'Comunicar-se usando a voz.', meaningEn: 'Express thoughts verbally.', synPt: ['conversar', 'dizer'], antPt: ['calar'], synEn: ['talk'], antEn: ['stay silent'] },
    ],
  },
];
