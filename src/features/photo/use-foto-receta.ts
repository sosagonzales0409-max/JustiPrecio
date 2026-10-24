import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { Alert } from "react-native";

import { api, queryKeys } from "@/api";
import type { NewImage, StoredImage } from "@/contract/share";
import { Toast } from "@/ui/toast";

import { elegirFoto, FORMATO_LOGO, FORMATO_PRODUCTO, preguntarOrigen } from "./elegir-foto";

interface Config {
  titulo: string; // "Foto del producto" / "Logo"
  formato: typeof FORMATO_PRODUCTO;
  queryKey: QueryKey;
  leer: () => Promise<StoredImage | null>;
  guardar: (imagen: NewImage) => Promise<void>;
  quitar: () => Promise<void>;
}

// Una imagen guardada (foto del producto o logo): leerla, agregarla o
// cambiarla, y quitarla.
function useImagen({ titulo, formato, queryKey, leer, guardar, quitar }: Config) {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey, queryFn: leer });
  const refrescar = () => queryClient.invalidateQueries({ queryKey });

  const guardarImagen = useMutation({ mutationFn: guardar, onSuccess: refrescar });
  const quitarImagen = useMutation({
    mutationFn: quitar,
    onSuccess: refrescar,
    onError: () => Toast.show("No se pudo quitar la imagen", "error"),
  });

  // Pregunta de dónde, la elige y la guarda.
  const agregar = async () => {
    try {
      const origen = await preguntarOrigen(titulo);
      if (!origen) return;
      const imagen = await elegirFoto(origen, formato);
      if (imagen) await guardarImagen.mutateAsync(imagen);
    } catch (error) {
      Toast.show(error instanceof Error ? error.message : "No se pudo guardar la imagen", "error");
    }
  };

  const foto = query.data ?? null;

  // Sin imagen: agregarla. Con imagen: cambiarla o quitarla.
  const abrirOpciones = () => {
    if (!foto) return void agregar();
    Alert.alert(titulo, undefined, [
      { text: "Cancelar", style: "cancel" },
      { text: "Quitar", style: "destructive", onPress: () => quitarImagen.mutate() },
      { text: "Cambiar", onPress: agregar },
    ]);
  };

  return { foto, cargando: query.isPending, guardando: guardarImagen.isPending, abrirOpciones };
}

export type FotoReceta = ReturnType<typeof useImagen>;

export const useFotoReceta = (recetaId: string) =>
  useImagen({
    titulo: "Foto del producto",
    formato: FORMATO_PRODUCTO,
    queryKey: queryKeys.recipeImage(recetaId),
    leer: () => api.getRecipeImage(recetaId),
    guardar: (imagen) => api.saveRecipeImage(recetaId, imagen),
    quitar: () => api.removeRecipeImage(recetaId),
  });

export const useLogo = () =>
  useImagen({
    titulo: "Logo",
    formato: FORMATO_LOGO,
    queryKey: queryKeys.logo,
    leer: () => api.getLogo(),
    guardar: (imagen) => api.saveLogo(imagen),
    quitar: () => api.removeLogo(),
  });
