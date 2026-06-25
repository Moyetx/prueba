// Definición del tablero de Monopoly (40 casillas).
// Tipos de casilla:
//   go        - salida
//   property  - propiedad de color (comprable, con casas/hotel)
//   railroad  - estación de tren
//   utility   - servicio (compañía de aguas / eléctrica)
//   tax       - impuesto
//   chance    - suerte
//   chest     - caja de comunidad
//   jail      - cárcel (solo de visita)
//   gotojail  - ve a la cárcel
//   parking   - parking gratuito
//
// Para las propiedades, `rent` es un array:
//   [solar, 1 casa, 2 casas, 3 casas, 4 casas, hotel]

export const BOARD = [
  { name: 'Salida', type: 'go' },
  { name: 'Avenida Mediterráneo', type: 'property', color: 'brown', price: 60, houseCost: 50, rent: [2, 10, 30, 90, 160, 250] },
  { name: 'Caja de Comunidad', type: 'chest' },
  { name: 'Avenida Báltica', type: 'property', color: 'brown', price: 60, houseCost: 50, rent: [4, 20, 60, 180, 320, 450] },
  { name: 'Impuesto sobre la Renta', type: 'tax', amount: 200 },
  { name: 'Estación Sur', type: 'railroad', price: 200 },
  { name: 'Avenida Oriental', type: 'property', color: 'lightblue', price: 100, houseCost: 50, rent: [6, 30, 90, 270, 400, 550] },
  { name: 'Suerte', type: 'chance' },
  { name: 'Avenida Vermont', type: 'property', color: 'lightblue', price: 100, houseCost: 50, rent: [6, 30, 90, 270, 400, 550] },
  { name: 'Avenida Connecticut', type: 'property', color: 'lightblue', price: 120, houseCost: 50, rent: [8, 40, 100, 300, 450, 600] },
  { name: 'Cárcel / De visita', type: 'jail' },
  { name: 'Plaza San Carlos', type: 'property', color: 'pink', price: 140, houseCost: 100, rent: [10, 50, 150, 450, 625, 750] },
  { name: 'Compañía Eléctrica', type: 'utility', price: 150 },
  { name: 'Avenida de los Estados', type: 'property', color: 'pink', price: 140, houseCost: 100, rent: [10, 50, 150, 450, 625, 750] },
  { name: 'Avenida Virginia', type: 'property', color: 'pink', price: 160, houseCost: 100, rent: [12, 60, 180, 500, 700, 900] },
  { name: 'Estación Oeste', type: 'railroad', price: 200 },
  { name: 'Plaza St. James', type: 'property', color: 'orange', price: 180, houseCost: 100, rent: [14, 70, 200, 550, 750, 950] },
  { name: 'Caja de Comunidad', type: 'chest' },
  { name: 'Avenida Tennessee', type: 'property', color: 'orange', price: 180, houseCost: 100, rent: [14, 70, 200, 550, 750, 950] },
  { name: 'Avenida Nueva York', type: 'property', color: 'orange', price: 200, houseCost: 100, rent: [16, 80, 220, 600, 800, 1000] },
  { name: 'Parking Gratuito', type: 'parking' },
  { name: 'Avenida Kentucky', type: 'property', color: 'red', price: 220, houseCost: 150, rent: [18, 90, 250, 700, 875, 1050] },
  { name: 'Suerte', type: 'chance' },
  { name: 'Avenida Indiana', type: 'property', color: 'red', price: 220, houseCost: 150, rent: [18, 90, 250, 700, 875, 1050] },
  { name: 'Avenida Illinois', type: 'property', color: 'red', price: 240, houseCost: 150, rent: [20, 100, 300, 750, 925, 1100] },
  { name: 'Estación Norte', type: 'railroad', price: 200 },
  { name: 'Avenida Atlántico', type: 'property', color: 'yellow', price: 260, houseCost: 150, rent: [22, 110, 330, 800, 975, 1150] },
  { name: 'Avenida Ventnor', type: 'property', color: 'yellow', price: 260, houseCost: 150, rent: [22, 110, 330, 800, 975, 1150] },
  { name: 'Compañía de Aguas', type: 'utility', price: 150 },
  { name: 'Jardines Marvin', type: 'property', color: 'yellow', price: 280, houseCost: 150, rent: [24, 120, 360, 850, 1025, 1200] },
  { name: 'Ve a la Cárcel', type: 'gotojail' },
  { name: 'Avenida Pacífico', type: 'property', color: 'green', price: 300, houseCost: 200, rent: [26, 130, 390, 900, 1100, 1275] },
  { name: 'Avenida Carolina del N.', type: 'property', color: 'green', price: 300, houseCost: 200, rent: [26, 130, 390, 900, 1100, 1275] },
  { name: 'Caja de Comunidad', type: 'chest' },
  { name: 'Avenida Pensilvania', type: 'property', color: 'green', price: 320, houseCost: 200, rent: [28, 150, 450, 1000, 1200, 1400] },
  { name: 'Estación Este', type: 'railroad', price: 200 },
  { name: 'Suerte', type: 'chance' },
  { name: 'Plaza del Parque', type: 'property', color: 'darkblue', price: 350, houseCost: 200, rent: [35, 175, 500, 1100, 1300, 1500] },
  { name: 'Impuesto de Lujo', type: 'tax', amount: 100 },
  { name: 'Paseo Tablado', type: 'property', color: 'darkblue', price: 400, houseCost: 200, rent: [50, 200, 600, 1400, 1700, 2000] },
];

// Número de propiedades de cada grupo de color (para detectar monopolios)
export const COLOR_GROUP_SIZE = {
  brown: 2, lightblue: 3, pink: 3, orange: 3,
  red: 3, yellow: 3, green: 3, darkblue: 2,
};

// Cartas de Suerte y Caja de Comunidad. Cada carta tiene un texto y un efecto.
// effect: { type, ... }
//   money: ajusta el saldo (amount +/-)
//   move: mueve a una posición (pos); collectGo si pasa por salida
//   moveBy: mueve relativo (steps)
//   jail: va a la cárcel
//   getOutOfJail: carta de salida de la cárcel
//   collectFromPlayers: cobra `amount` a cada otro jugador
//   repairs: paga por casa/hotel (perHouse, perHotel)
export const CHANCE_CARDS = [
  { text: 'Avanza hasta la Salida. Cobra 200€.', effect: { type: 'move', pos: 0, collectGo: true } },
  { text: 'Avanza hasta Avenida Illinois.', effect: { type: 'move', pos: 24, collectGo: true } },
  { text: 'Avanza hasta Plaza St. James.', effect: { type: 'move', pos: 11, collectGo: true } },
  { text: 'El banco te paga un dividendo de 50€.', effect: { type: 'money', amount: 50 } },
  { text: 'Sal de la cárcel gratis. Guarda esta carta.', effect: { type: 'getOutOfJail' } },
  { text: 'Retrocede 3 casillas.', effect: { type: 'moveBy', steps: -3 } },
  { text: 'Ve a la Cárcel directamente.', effect: { type: 'jail' } },
  { text: 'Obras: paga 25€ por casa y 100€ por hotel.', effect: { type: 'repairs', perHouse: 25, perHotel: 100 } },
  { text: 'Multa por exceso de velocidad: paga 15€.', effect: { type: 'money', amount: -15 } },
  { text: 'Avanza hasta la Estación Sur.', effect: { type: 'move', pos: 5, collectGo: true } },
  { text: 'Has sido elegido presidente. Paga 50€ a cada jugador.', effect: { type: 'collectFromPlayers', amount: -50 } },
  { text: 'Tu edificio gana el premio de belleza. Cobra 100€.', effect: { type: 'money', amount: 100 } },
];

export const CHEST_CARDS = [
  { text: 'Avanza hasta la Salida. Cobra 200€.', effect: { type: 'move', pos: 0, collectGo: true } },
  { text: 'Error del banco a tu favor. Cobra 200€.', effect: { type: 'money', amount: 200 } },
  { text: 'Gastos médicos. Paga 50€.', effect: { type: 'money', amount: -50 } },
  { text: 'Sal de la cárcel gratis. Guarda esta carta.', effect: { type: 'getOutOfJail' } },
  { text: 'Ve a la Cárcel directamente.', effect: { type: 'jail' } },
  { text: 'Devolución de Hacienda. Cobra 20€.', effect: { type: 'money', amount: 20 } },
  { text: 'Es tu cumpleaños. Cobra 10€ de cada jugador.', effect: { type: 'collectFromPlayers', amount: 10 } },
  { text: 'Herencia. Cobra 100€.', effect: { type: 'money', amount: 100 } },
  { text: 'Pago del seguro de vida. Cobra 100€.', effect: { type: 'money', amount: 100 } },
  { text: 'Paga la consulta del médico: 50€.', effect: { type: 'money', amount: -50 } },
  { text: 'Paga la factura del hospital: 100€.', effect: { type: 'money', amount: -100 } },
  { text: 'Obras públicas: paga 40€ por casa y 115€ por hotel.', effect: { type: 'repairs', perHouse: 40, perHotel: 115 } },
];

export const TOKENS = ['🎩', '🚗', '🐕', '🚢', '👢', '🐈'];
export const TOKEN_NAMES = ['Sombrero', 'Coche', 'Perro', 'Barco', 'Bota', 'Gato'];
