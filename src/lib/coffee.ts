import * as WebBrowser from 'expo-web-browser';

// Links de "Invitame un café". Se pueden cambiar con variables de entorno (ver .env.example)
// sin tocar el código; si no se definen, se usan estos.
export const COFFEE_LINKS = [
  {
    id: 'buymeacoffee',
    label: 'Buy Me a Coffee',
    icon: 'coffee-outline',
    // Amarillo ocre claro, de un solo tono.
    colors: ['#FFD54A'],
    textColor: '#2B1F00',
    url: process.env.EXPO_PUBLIC_COFFEE_URL_BMC || 'https://buymeacoffee.com/hansvekoniU',
  },
  {
    id: 'mercadopago',
    label: 'Mercado Pago',
    icon: 'cash-fast',
    // Degradado de izquierda a derecha: azul de Mercado Pago a amarillo.
    colors: ['#009EE3', '#FFE600'],
    textColor: '#0B1B2B',
    url: process.env.EXPO_PUBLIC_COFFEE_URL_MP || 'https://link.mercadopago.com.ar/hans1',
  },
] as const;

export const openCoffeeLink = (url: string) => WebBrowser.openBrowserAsync(url);
