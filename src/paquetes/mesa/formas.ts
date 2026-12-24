/* Cómo se acomoda cada receta en la tabla. Están todas juntas para ver de un vistazo que no haya dos iguales.
   Correrlas de lugar o espejarlas da lo mismo. La que no está acá vale en cualquier orden. */

export const LETRAS: Readonly<Record<string, string>> = {
  T: 'base:tronco', M: 'base:tabla', P: 'base:pizarra', L: 'base:ladrillo', A: 'base:arcilla', D: 'base:esquirla', N: 'base:nubita', F: 'base:fronda', V: 'base:lampara',
  H: 'maquinas:lingote-hierro', C: 'maquinas:lingote-cobre', E: 'maquinas:engranaje', X: 'maquinas:chapa', K: 'maquinas:cable', J: 'maquinas:eje', S: 'maquinas:cinta',
  G: 'cofres:engranaje', O: 'horizonte:oro', U: 'fauna:huevo', I: 'escarcha:hielo', Q: 'prisma:cristal', q: 'prisma:nucleo', c: 'cuevas:cristal', o: 'volcan:obsidiana',
  s: 'hongos:sombrero', t: 'hongos:tallo', f: 'jardin:soplo', a: 'jardin:azada', b: 'liquidos:balde', j: 'granja:tijera',
};

/** Renglones de arriba hacia abajo, separados por barras. */
export const FORMAS: readonly (readonly [da: string, forma: string])[] = [
  ['mesa:trabajo', 'MM/MM'],
  // Luces
  ['base:lampara', 'D/P'], ['escarcha:farol', 'I/D/I'], ['cuevas:farol', ' c /cLc'], ['muebles:farol-mesa', 'V/P'], ['muebles:farol-colgante', 'P/V'], ['muebles:farol-pared', 'PV'],
  // Casa
  ['muebles:ventana', 'MPM'], ['muebles:mesa', 'MMM/M M'], ['muebles:silla', 'M/M'], ['muebles:estante', 'MM/FF/MM'], ['muebles:hogar', 'LTL/LTL'], ['muebles:cuadro', 'M/N'], ['muebles:maceta', ' F /A A'],
  ['pueblo:puerta', 'MM/MM/MM'], ['pueblo:cama', 'NNN/MMM'], ['pueblo:diario', 'M/F/M'], ['pueblo:anillo', ' D /D D/D D'],
  ...['madera', 'piedra', 'ladrillo'].flatMap((de) => { const x = { madera: 'M', piedra: 'P', ladrillo: 'L' }[de]!; return [[`formas:losa-${de}`, 'xxx'], [`formas:escalera-${de}`, 'x /xx'], [`formas:techo-${de}`, '  x/ x /x  ']].map(([id, f]) => [id!, f!.replaceAll('x', x)] as const); }),
  // Pueblo, corral y granja
  ['pueblo:estandarte', 'TDN/T N/T  '], ['pueblo:almacen', 'MMM/L L/MMM'], ['pueblo:puesto', 'PP/MM/MM'], ['pueblo:mercado', 'NNN/MDM/M M'], ['pueblo:muelle', 'NDN/MMM/M M'],
  ['corral:cerca', 'MTM'], ['corral:porton', 'M/M/M'], ['corral:colmena', 'MMM/fNf/MMM'], ['granja:compostera', 'M M/M M/MMM'], ['granja:comedero', 'M M/MTM'], ['granja:aspersor', 'C/C/P'], ['clima:pararrayos', ' D / D /L L'],
  // Agua, aire y viajes
  ['liquidos:canal', 'M M/ M '], ['liquidos:canal-piedra', 'P P/ P '], ['liquidos:compuerta', 'MTM/ M '], ['liquidos:balde', 'MPM/ M '], ['liquidos:cano', 'AAA'], ['liquidos:pozo', 'MMM/PTP/PPP'], ['liquidos:bomba', ' T /MMM/PPP'], ['liquidos:molino', 'MTM/TPT/MTM'],
  ['botes:bote', 'M M/MMM/T T'], ['muelles:grua', 'TTT/TM /PPP'], ['puerto:mercado', 'NMN/M M/LML'], ['barco:barco', 'NDN/GTG/GTG'], ['corrientes:respiradero', 'NGN/L L'], ['horizonte:bengala', 'D/D/M'], ['horizonte:bloque-oro', 'OO/OO'],
  ['molienda:lavadora', 'MTM/M M/PMP'], ['molienda:molino', 'MTM/PPP/PPP'], ['experiencia:mesa', ' M /DPD/PPP'],
  // Máquinas
  ['maquinas:eje', 'T/T'], ['maquinas:engranaje', ' M /MPM/ M '], ['maquinas:molino', 'NMN/MEM/NMN'], ['maquinas:rueda', 'MMM/MEM/MMM'], ['maquinas:cinta', 'NJN/M M'], ['maquinas:caja', 'MMM/M M/MMM'], ['maquinas:horno', 'PPP/P P/PPP'],
  ['maquinas:sierra', 'TET/P P/P P'], ['maquinas:taladro', 'PEP/PTP/DDD'], ['maquinas:prensa', 'PEP/PHP/PHP'], ['maquinas:tolva', 'HMH/ M '], ['maquinas:elevador', 'S/X/S'], ['maquinas:embrague', 'E/C'],
  ['maquinas:palanca', 'T/P'], ['maquinas:pisador', 'M/P'], ['maquinas:luz', 'KDK/ P '], ['maquinas:paso', 'KDK/ H '], ['maquinas:llenado', 'KHK/ P '], ['maquinas:inversor', 'KPK/ H '], ['maquinas:lampara', 'V/K'], ['maquinas:puerta', 'XK/X '],
  ['maquinas:cosechadora', 'XXX/EaE'], ['maquinas:ordenadora', 'XbX/C C'], ['maquinas:esquiladora', ' j /XEX'],
  // Herramientas y armas
  ['herramientas:pico-madera', 'MMM/ T / T '], ['herramientas:cincel', 'PPP/ T / T '], ['maquinas:pico', 'HHH/ T / T '], ['volcan:pico', 'ooo/ T / T '], ['supervivencia:pico-diamante', 'DDD/ T / T '],
  ['herramientas:pala', 'P/T/T'], ['jardin:azada', 'PP/ T/ T'], ['herramientas:garra', 'PTP/ T / T '], ['supervivencia:hacha-hierro', 'HH/HT/ T'], ['granja:tijera', ' H/H '],
  ['herramientas:espada', 'P/P/T'], ['maquinas:espada', 'H/H/T'], ['herramientas:espada-diamante', 'D/D/T'], ['escarcha:lanza', 'III/ITI/ T '], ['hongos:maza', 'sts/sts/ t '], ['prisma:nucleo', 'QDQ'], ['prisma:resonador', 'Q Q/QqQ/Q Q'],
  ['gancho:gancho', 'DDD/GTG/ T '], ['pesca:cana', ' TF/ TF/D F'], ['supervivencia:arco', ' TN/T  / TN'], ['supervivencia:flecha', 'P/M/F'], ['supervivencia:escudo', 'MPM/MPM/M M'],
  ...[['cobre', 'C'], ['hierro', 'H'], ['diamante', 'D']].flatMap(([de, x]) => [['casco', 'xxx/x x'], ['peto', 'x x/xxx/xxx'], ['pantalon', 'xxx/x x/x x'], ['botas', 'x x/x x']].map(([id, f]) => [`supervivencia:${id}-${de}`, f!.replaceAll('x', x!)] as const)),
];
