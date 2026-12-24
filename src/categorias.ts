// Pasillos del super: nombre, color, ícono y palabras para adivinar dónde va cada producto.
// El orden es un recorrido típico; luego cada teléfono aprende el de su super (ordenPasillos.ts).
// Ningún pasillo usa el azul ni los grises de la app, que quedan para botones y textos.

export interface Pasillo {
  nombre: string;
  color: string; // fondo del ícono
  tinte: string; // fondo suave
  texto: string; // texto sobre el tinte
  icono: string; // trazo SVG (viewBox 0 0 24 24)
  palabras: string[];
}

export const PASILLOS: Pasillo[] = [
  {
    nombre: 'Frutas y verduras', color: '#16a34a', tinte: '#dcfce7', texto: '#14532d',
    icono: 'M12 8c-2.5-2.5-8-1.5-8 4 0 4.5 3.5 9 8 9s8-4.5 8-9c0-5.5-5.5-6.5-8-4zM12 8c0-2 1-4 3.5-5',
    palabras: [
      'platano', 'banana', 'manzana', 'pera', 'naranja', 'mandarina', 'limon', 'lima', 'uva', 'frutilla',
      'fresa', 'kiwi', 'piña', 'pina', 'mango', 'papaya', 'durazno', 'melon', 'sandia', 'palta', 'aguacate',
      'tomate', 'jitomate', 'lechuga', 'cebolla', 'cebollin', 'ajo', 'papa', 'patata', 'zanahoria', 'pepino',
      'zapallo', 'zapallito', 'calabaza', 'calabacin', 'brocoli', 'coliflor', 'espinaca', 'acelga', 'pimiento',
      'pimenton', 'aji', 'chile', 'cilantro', 'perejil', 'albahaca', 'apio', 'champiñon', 'champinon', 'choclo',
      'elote', 'fruta', 'verdura', 'betarraga', 'remolacha', 'repollo', 'berenjena', 'arandano', 'cereza',
      'ciruela', 'jengibre', 'camote', 'ensalada',
    ],
  },
  {
    nombre: 'Panadería', color: '#b45309', tinte: '#fef3c7', texto: '#78350f',
    icono: 'M4 11a4 4 0 0 1 4-6h8a4 4 0 0 1 4 6v8H4zM9 9v3M13 9v3',
    palabras: [
      'pan', 'marraqueta', 'hallulla', 'baguette', 'bolillo', 'telera', 'queque', 'pastel', 'torta',
      'croissant', 'medialuna', 'dobladita', 'pan de molde', 'pan integral', 'pan amasado', 'kuchen',
    ],
  },
  {
    nombre: 'Carnicería y pescadería', color: '#dc2626', tinte: '#fee2e2', texto: '#7f1d1d',
    icono: 'M15 3a5 5 0 0 1 0 10l-3-3a5 5 0 0 1 3-7zM12 10l-6 6M5 15l-1 4 4-1',
    palabras: [
      'carne', 'pollo', 'pechuga', 'trutro', 'pavo', 'cerdo', 'chancho', 'vacuno', 'res', 'molida', 'bistec',
      'costilla', 'chuleta', 'lomo', 'filete', 'asado', 'pescado', 'salmon', 'merluza', 'reineta', 'tilapia',
      'camaron', 'marisco', 'hamburguesa', 'carne molida',
    ],
  },
  {
    nombre: 'Fiambrería y quesos', color: '#ea580c', tinte: '#ffedd5', texto: '#7c2d12',
    icono: 'M3 16 18 6l3 3v10H3zM3 16h18M9 13v0M15 15v0',
    palabras: [
      'jamon', 'salame', 'mortadela', 'queso', 'quesillo', 'queso laminado', 'salchicha', 'vienesa',
      'tocino', 'chorizo', 'longaniza', 'pate', 'fiambre', 'aceituna',
    ],
  },
  {
    nombre: 'Lácteos y huevos', color: '#0d9488', tinte: '#ccfbf1', texto: '#134e4a',
    icono: 'M9 3h6M10 3v3l-2 3v11a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V9l-2-3V3M8 13h8',
    palabras: [
      'leche', 'yogur', 'yogurt', 'yoghurt', 'mantequilla', 'margarina', 'crema', 'nata', 'huevo', 'manjar',
      'dulce de leche', 'postre', 'flan', 'leche cultivada', 'kefir',
    ],
  },
  {
    nombre: 'Congelados', color: '#0891b2', tinte: '#cffafe', texto: '#164e63',
    icono: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9',
    palabras: ['helado', 'congelado', 'congelada', 'hielo', 'nugget', 'pizza congelada', 'papas prefritas', 'verduras congeladas'],
  },
  {
    nombre: 'Arroz, pastas y legumbres', color: '#a16207', tinte: '#fef9c3', texto: '#713f12',
    icono: 'M3 11h18a9 9 0 0 1-18 0zM8 7l1 2M12 5v4M16 7l-1 2',
    palabras: [
      'arroz', 'fideo', 'pasta', 'spaghetti', 'espagueti', 'tallarin', 'lasaña', 'lasana', 'harina', 'lenteja',
      'poroto', 'frijol', 'garbanzo', 'quinoa', 'quinua', 'semola', 'pure', 'cuscus',
    ],
  },
  {
    nombre: 'Aceites, salsas y condimentos', color: '#65a30d', tinte: '#ecfccb', texto: '#365314',
    icono: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
    palabras: [
      'aceite', 'vinagre', 'sal', 'azucar', 'endulzante', 'mayonesa', 'ketchup', 'mostaza', 'salsa', 'especia',
      'oregano', 'comino', 'pimienta', 'merken', 'curry', 'caldo', 'sopa', 'aderezo', 'salsa de tomate', 'pebre',
    ],
  },
  {
    nombre: 'Conservas', color: '#e11d48', tinte: '#ffe4e6', texto: '#881337',
    icono: 'M6 6c0-1.1 2.7-2 6-2s6 .9 6 2v12c0 1.1-2.7 2-6 2s-6-.9-6-2zM6 6c0 1.1 2.7 2 6 2s6-.9 6-2M6 12h12',
    palabras: ['atun', 'jurel', 'sardina', 'conserva', 'en lata', 'lata', 'durazno en conserva', 'choclo en lata', 'arvejas', 'palmito'],
  },
  {
    nombre: 'Desayuno y café', color: '#92400e', tinte: '#fde8d7', texto: '#5c2d0c',
    icono: 'M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3',
    palabras: [
      'cafe', 'te', 'infusion', 'cereal', 'avena', 'granola', 'mermelada', 'miel', 'cacao', 'chocolate en polvo',
      'milo', 'nescafe', 'leche en polvo', 'tostada',
    ],
  },
  {
    nombre: 'Galletas, dulces y snacks', color: '#db2777', tinte: '#fce7f3', texto: '#831843',
    icono: 'M12 3a9 9 0 1 0 9 9 4 4 0 0 1-5-5 4 4 0 0 1-4-4zM8.5 12v0M12 16v0M15.5 14v0',
    palabras: [
      'galleta', 'chocolate', 'dulce', 'caramelo', 'chicle', 'snack', 'papas fritas', 'mani', 'nuez',
      'almendra', 'frutos secos', 'barra de cereal', 'gomitas', 'golosina', 'ramitas', 'cabritas', 'palomitas',
    ],
  },
  {
    nombre: 'Bebidas y jugos', color: '#059669', tinte: '#d1fae5', texto: '#064e3b',
    icono: 'M6 3h12l-1.5 17a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1zM6.5 9h11',
    palabras: ['agua', 'bebida', 'gaseosa', 'refresco', 'coca', 'sprite', 'jugo', 'zumo', 'nectar', 'soda', 'agua mineral', 'isotonica', 'energetica'],
  },
  {
    nombre: 'Vinos y licores', color: '#9f1239', tinte: '#fde2e7', texto: '#4c0519',
    icono: 'M8 3h8v5a4 4 0 0 1-8 0zM12 12v8M8 21h8',
    palabras: ['vino', 'cerveza', 'pisco', 'ron', 'vodka', 'whisky', 'tequila', 'espumante', 'champaña', 'licor', 'gin'],
  },
  {
    nombre: 'Limpieza', color: '#7c3aed', tinte: '#ede9fe', texto: '#4c1d95',
    icono: 'M9 11h6v10H9zM10 11V7h4v4M14 8h3M17 5v5',
    palabras: [
      'detergente', 'lavaloza', 'lavalozas', 'lavavajilla', 'cloro', 'lejia', 'suavizante', 'esponja',
      'bolsa de basura', 'bolsas de basura', 'limpiador', 'desinfectante', 'escoba', 'trapero', 'virutilla',
      'jabon de ropa', 'quitamanchas', 'limpiavidrios', 'cera', 'guantes', 'pastillas lavavajillas',
    ],
  },
  {
    nombre: 'Papeles', color: '#c026d3', tinte: '#fae8ff', texto: '#701a75',
    icono: 'M8 4h10v16H8M8 4a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3M8 4a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3',
    palabras: [
      'papel higienico', 'confort', 'toalla de papel', 'toallas de papel', 'nova', 'servilleta', 'pañuelo',
      'panuelo', 'papel aluminio', 'alusa', 'film', 'papel film', 'papel mantequilla',
    ],
  },
  {
    nombre: 'Cuidado personal', color: '#9333ea', tinte: '#f3e8ff', texto: '#581c87',
    icono: 'M9 9h6v12H9zM11 9V5h4M12 5V3',
    palabras: [
      'shampoo', 'champu', 'acondicionador', 'jabon', 'pasta de dientes', 'pasta dental', 'cepillo de dientes',
      'desodorante', 'toalla higienica', 'toallitas', 'tampon', 'algodon', 'afeitar', 'crema corporal',
      'protector solar', 'hilo dental', 'enjuague bucal', 'colonia', 'gel',
    ],
  },
  {
    nombre: 'Bebés', color: '#f43f5e', tinte: '#ffe4e6', texto: '#881337',
    icono: 'M9 8h6v12a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1zM10 8V6a2 2 0 0 1 4 0v2M9 13h6',
    palabras: ['pañal', 'panal', 'toallitas humedas', 'papilla', 'formula', 'mamadera', 'chupete'],
  },
  {
    nombre: 'Mascotas', color: '#4d7c0f', tinte: '#ecfccb', texto: '#1a2e05',
    icono: 'M12 13c-3 0-5 3-5 5 0 1.5 1.5 2 2.5 2s1.5-.5 2.5-.5 1.5.5 2.5.5 2.5-.5 2.5-2c0-2-2-5-5-5zM6 9v0M10 6v0M14 6v0M18 9v0',
    palabras: ['comida de perro', 'comida de gato', 'comida para perro', 'comida para gato', 'arena', 'croqueta', 'mascota', 'alimento perro', 'alimento gato'],
  },
  {
    nombre: 'Otros', color: '#78716c', tinte: '#f5f5f4', texto: '#292524',
    icono: 'M6 8h12l-1 12H7zM9 8V6a3 3 0 0 1 6 0v2',
    palabras: [],
  },
];

export const CATEGORIAS = PASILLOS.map((p) => p.nombre);
const OTROS = PASILLOS[PASILLOS.length - 1];

// Nombres de la primera versión de la app, para no perder lo ya guardado.
const NOMBRES_ANTIGUOS: Record<string, string> = {
  'Carnes y pescados': 'Carnicería y pescadería',
  'Higiene personal': 'Cuidado personal',
  'Bebidas': 'Bebidas y jugos',
};

export function infoPasillo(nombre: string): Pasillo {
  return PASILLOS.find((p) => p.nombre === nombre) ?? OTROS;
}

/** Devuelve un nombre de pasillo válido; las categorías viejas se re-adivinan. */
export function pasilloValido(categoria: string, nombreProducto: string): string {
  if (CATEGORIAS.includes(categoria)) return categoria;
  return NOMBRES_ANTIGUOS[categoria] ?? adivinarCategoria(nombreProducto);
}

export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Busca primero las frases más largas ("papel higienico" antes que "papel").
const INDICE = PASILLOS.flatMap((p) => p.palabras.map((w) => ({ cat: p.nombre, w: normalizar(w) })))
  .sort((a, b) => b.w.length - a.w.length);

export function adivinarCategoria(nombre: string): string {
  const n = normalizar(nombre);
  const palabras = n.split(' ');
  for (const { cat, w } of INDICE) {
    if (w.includes(' ')) {
      if (n.includes(w)) return cat;
    } else if (palabras.some((x) => x === w || x === w + 's' || x === w + 'es')) {
      return cat;
    }
  }
  return OTROS.nombre;
}

// Las palabras de arriba van sin tildes para buscar; así se muestran al sugerirlas.
const CON_TILDE: Record<string, string> = {
  platano: 'plátano', limon: 'limón', melon: 'melón', sandia: 'sandía', brocoli: 'brócoli',
  champinon: 'champiñón', 'champiñon': 'champiñón', aji: 'ají', arandano: 'arándano', pina: 'piña',
  pimenton: 'pimentón', cebollin: 'cebollín', calabacin: 'calabacín', jamon: 'jamón', pate: 'paté',
  salmon: 'salmón', camaron: 'camarón', lasana: 'lasaña', semola: 'sémola', pure: 'puré', cuscus: 'cuscús',
  azucar: 'azúcar', oregano: 'orégano', merken: 'merkén', atun: 'atún', cafe: 'café', te: 'té',
  infusion: 'infusión', nescafe: 'Nescafé', mani: 'maní', isotonica: 'bebida isotónica',
  energetica: 'bebida energética', nectar: 'néctar', lejia: 'lejía', jabon: 'jabón',
  'jabon de ropa': 'jabón de ropa', 'papel higienico': 'papel higiénico', panuelo: 'pañuelo',
  champu: 'champú', 'toalla higienica': 'toalla higiénica', tampon: 'tampón', algodon: 'algodón',
  panal: 'pañal', formula: 'fórmula', 'toallitas humedas': 'toallitas húmedas',
  yogur: '', yoghurt: '', 'leche cultivada': 'leche cultivada', tallarin: 'tallarín', 'en lata': '',
  lata: '', conserva: '', congelado: '', congelada: '', fruta: '', verdura: '', dulce: '', snack: '',
  mascota: '', fiambre: '', especia: '', golosina: '', postre: '', guantes: 'guantes de limpieza',
};

/** Palabras del diccionario, para sugerir aunque la familia nunca las haya escrito. */
export function palabrasDiccionario(): { nombre: string; categoria: string }[] {
  const vistos = new Set<string>();
  const salida: { nombre: string; categoria: string }[] = [];
  for (const p of PASILLOS) {
    for (const w of p.palabras) {
      const mostrar = w in CON_TILDE ? CON_TILDE[w] : w;
      const clave = normalizar(mostrar);
      if (mostrar.length < 3 || vistos.has(clave)) continue;
      vistos.add(clave);
      salida.push({ nombre: mostrar.charAt(0).toUpperCase() + mostrar.slice(1), categoria: p.nombre });
    }
  }
  return salida;
}
