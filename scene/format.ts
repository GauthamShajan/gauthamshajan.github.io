/**
 * The file the browser loads (public/scene.bin), shared by the build script and the page.
 *
 * It is a gzip of:
 *   Uint32 x 4   magic, object count, vertex count, index count
 *   Float32 x 3  pivot, per object (the point each object turns around)
 *   Int16 x 3V   positions as x..., y..., z... planes, delta coded, 1 unit = 1 / POSITION_SCALE
 *   Int8  x 3V   normals, same planes and delta coding
 *   Uint8 x 3V   colours, same planes and delta coding
 *   Uint8 x V    object id
 *   Uint16 x I   triangle indices, delta coded, in the order they are drawn on
 */
export const MAGIC = 0x31424952;
export const POSITION_SCALE = 16000;

/** Most objects the shader has room for. */
export const MAX_OBJECTS = 32;

/**
 * Triangles for the whole scene, not per object. Adding objects makes each one
 * a little coarser; it never makes the scene heavier.
 */
export const TRIANGLE_BUDGET = 30_000;
