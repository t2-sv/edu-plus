// Salutation selon l'heure locale de l'appareil.
export function salutation(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'Bonjour';
  if (h >= 12 && h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}
