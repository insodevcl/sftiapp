// Activar la poda automática de imágenes al sincronizar una auditoría.
// La función `deleteImagenes` está implementada y se usa en el borrado manual
// de un registro (cascade). Este flag habilita además el borrado de las
// imágenes cuando la auditoría queda sincronizada.
// Debe activarse cuando el backend persista las imágenes received.
export const PRUNE_IMAGES_AFTER_SYNC = false;
