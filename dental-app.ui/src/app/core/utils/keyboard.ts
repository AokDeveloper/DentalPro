/**
 * Ekran klavyesi açılınca ekranın görünen kısmı CSS'e yazılır (--ol-view-top, --ol-view-height) ve alttan açılan
 * pencereler klavyenin üstüne oturur. Telefon tarayıcıları sabit duran öğeleri (position: fixed) klavyenin arkasında bırakır.
 */
export function followKeyboard() {
  const view = window.visualViewport;
  if (!view) return;
  const root = document.documentElement.style;

  const place = () => {
    const field = document.activeElement?.matches('input, textarea') ? document.activeElement : null;
    // Görünen kısım iki parmakla yakınlaştırınca da küçülür; o zaman pencereler yerinde kalır
    if (!field || view.scale > 1.01) {
      root.removeProperty('--ol-view-top');
      root.removeProperty('--ol-view-height');
      return null;
    }
    root.setProperty('--ol-view-top', `${view.offsetTop}px`);
    root.setProperty('--ol-view-height', `${view.height}px`);
    return field;
  };

  view.addEventListener('scroll', place);
  view.addEventListener('resize', () => {
    const field = place();
    const content = field?.closest('.p-dialog-content');
    if (!field || !content) return;
    // Pencere kısalınca yazılan alan görünür kalsın
    const hidden = field.getBoundingClientRect().bottom + 16 - content.getBoundingClientRect().bottom;
    if (hidden > 0) content.scrollTop += hidden;
  });
}
