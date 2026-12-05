import type { Libro, Nota } from './types'
import { nuevoLibro } from './nuevo'
import { uid } from './util'

type Semilla = Partial<Libro> & { titulo: string; autor: string }

const S: Semilla[] = [
  { titulo: 'Cien años de soledad', autor: 'Gabriel García Márquez', paginas: 471, generos: ['Novela', 'Literatura latinoamericana'], estado: 'leido', calificacion: 5, inicio: '2026-01-04', fin: '2026-02-11', resena: 'La releí después de muchos años y esta vez me fijé en las mujeres de la casa. Úrsula sostiene todo el libro.', relecturas: 1 },
  { titulo: 'Rayuela', autor: 'Julio Cortázar', paginas: 600, generos: ['Novela', 'Literatura latinoamericana'], estado: 'leido', calificacion: 4, inicio: '2025-09-02', fin: '2025-10-20' },
  { titulo: 'Pedro Páramo', autor: 'Juan Rulfo', paginas: 124, generos: ['Novela', 'Clásico'], estado: 'leido', calificacion: 4.5, inicio: '2026-03-01', fin: '2026-03-04' },
  { titulo: 'Ficciones', autor: 'Jorge Luis Borges', paginas: 224, generos: ['Cuento', 'Clásico'], estado: 'leido', calificacion: 5, inicio: '2026-04-10', fin: '2026-05-02', prestadoA: 'Laura', prestadoDesde: '2026-10-02' },
  { titulo: 'La casa de los espíritus', autor: 'Isabel Allende', paginas: 448, generos: ['Novela'], estado: 'leido', calificacion: 4, inicio: '2026-05-05', fin: '2026-06-01' },
  { titulo: 'Dune', autor: 'Frank Herbert', paginas: 704, generos: ['Ciencia ficción'], formato: 'ebook', estado: 'leido', calificacion: 4.5, inicio: '2026-06-03', fin: '2026-07-15' },
  { titulo: 'El nombre del viento', autor: 'Patrick Rothfuss', paginas: 880, generos: ['Fantasía'], estado: 'leido', calificacion: 4, inicio: '2025-11-01', fin: '2025-12-20' },
  { titulo: 'Sapiens', autor: 'Yuval Noah Harari', paginas: 496, generos: ['Divulgación'], formato: 'audiolibro', estado: 'leido', calificacion: 3.5, inicio: '2026-07-16', fin: '2026-08-09' },
  { titulo: 'Kafka en la orilla', autor: 'Haruki Murakami', paginas: 592, generos: ['Novela'], estado: 'leido', calificacion: 4, inicio: '2026-08-10', fin: '2026-09-05' },
  { titulo: 'Momo', autor: 'Michael Ende', paginas: 272, generos: ['Fantasía', 'Juvenil'], estado: 'leido', calificacion: 5, inicio: '2026-09-06', fin: '2026-09-14', relecturas: 3, resena: 'Cada vez que lo leo entiendo algo distinto sobre los hombres grises.' },
  { titulo: 'El túnel', autor: 'Ernesto Sabato', paginas: 160, generos: ['Novela'], estado: 'leido', calificacion: 3.5, inicio: '2026-09-15', fin: '2026-09-18' },
  { titulo: 'Delirio', autor: 'Laura Restrepo', paginas: 344, generos: ['Novela', 'Literatura latinoamericana'], estado: 'leido', calificacion: 4.5, inicio: '2026-09-20', fin: '2026-10-12' },
  { titulo: 'La vorágine', autor: 'José Eustasio Rivera', paginas: 320, generos: ['Clásico', 'Literatura latinoamericana'], estado: 'leido', calificacion: 4, inicio: '2026-10-13', fin: '2026-10-30', resena: 'Los Llanos y la selva como un personaje que se traga a todos.' },
  { titulo: 'Solaris', autor: 'Stanisław Lem', paginas: 256, generos: ['Ciencia ficción'], estado: 'leido', calificacion: 4, inicio: '2026-11-01', fin: '2026-11-09' },
  { titulo: 'Siddhartha', autor: 'Hermann Hesse', paginas: 160, generos: ['Novela', 'Filosofía'], estado: 'leido', calificacion: 3.5, inicio: '2026-11-10', fin: '2026-11-14' },
  { titulo: 'Los detectives salvajes', autor: 'Roberto Bolaño', paginas: 624, generos: ['Novela', 'Literatura latinoamericana'], estado: 'leyendo', inicio: '2026-11-15', paginaActual: 237, progreso: 38 },
  { titulo: 'Proyecto Hail Mary', autor: 'Andy Weir', paginas: 496, generos: ['Ciencia ficción'], formato: 'ebook', estado: 'leyendo', inicio: '2026-11-20', paginaActual: 357, progreso: 72 },
  { titulo: '2666', autor: 'Roberto Bolaño', paginas: 1128, generos: ['Novela'], estado: 'pendiente', creado: '2025-11-03T10:00:00Z' },
  { titulo: 'Fahrenheit 451', autor: 'Ray Bradbury', paginas: 192, generos: ['Ciencia ficción', 'Clásico'], estado: 'pendiente', creado: '2025-05-20T10:00:00Z' },
  { titulo: 'Middlemarch', autor: 'George Eliot', paginas: 880, generos: ['Clásico', 'Novela'], estado: 'pendiente', creado: '2026-03-12T10:00:00Z' },
  { titulo: 'El infinito en un junco', autor: 'Irene Vallejo', paginas: 448, generos: ['Ensayo'], estado: 'pendiente', creado: '2026-06-08T10:00:00Z' },
  { titulo: 'La sombra del viento', autor: 'Carlos Ruiz Zafón', paginas: 576, generos: ['Misterio', 'Novela'], estado: 'pendiente', creado: '2026-08-21T10:00:00Z' },
  { titulo: 'Klara y el Sol', autor: 'Kazuo Ishiguro', paginas: 352, generos: ['Ciencia ficción', 'Novela'], estado: 'pendiente', creado: '2026-11-28T10:00:00Z' },
  { titulo: 'Ulises', autor: 'James Joyce', paginas: 1040, generos: ['Clásico'], estado: 'abandonado', progreso: 12, paginaActual: 125, inicio: '2025-07-01' },
  { titulo: 'Juego de tronos', autor: 'George R. R. Martin', paginas: 800, generos: ['Fantasía'], estado: 'abandonado', progreso: 30, paginaActual: 240, inicio: '2026-02-15' },
  { titulo: 'El olvido que seremos', autor: 'Héctor Abad Faciolince', paginas: 280, generos: ['Biografía', 'Literatura latinoamericana'], estado: 'deseado' },
  { titulo: 'Piranesi', autor: 'Susanna Clarke', paginas: 272, generos: ['Fantasía'], estado: 'deseado' },
  { titulo: 'Temporada de huracanes', autor: 'Fernanda Melchor', paginas: 224, generos: ['Novela', 'Literatura latinoamericana'], estado: 'deseado' }
]

export function librosDeEjemplo(): { libros: Libro[]; notas: Nota[] } {
  const libros = S.map(({ autor, ...resto }) => nuevoLibro({ ...resto, autores: [autor] }))
  const id = (t: string) => libros.find((l) => l.titulo === t)!.id
  const n = (titulo: string, tipo: Nota['tipo'], texto: string, color: Nota['color'], pagina?: number): Nota => ({
    id: uid(), libroId: id(titulo), tipo, texto, color, pagina: pagina ?? null, creado: new Date().toISOString()
  })
  const notas: Nota[] = [
    n('La vorágine', 'cita', 'Antes que me hubiera apasionado por mujer alguna, jugué mi corazón al azar y me lo ganó la Violencia.', 'rosa', 7),
    n('La vorágine', 'nota', 'Comparar con los paisajes de Villavicencio que conozco. ¿Cambió tanto?', 'amarillo'),
    n('Cien años de soledad', 'nota', 'Hacer el árbol genealógico de los Buendía antes de la tercera relectura.', 'verde'),
    n('Los detectives salvajes', 'nota', 'Voy por la parte de los testimonios. Anotar quién habla en cada uno.', 'azul', 237),
    n('Momo', 'nota', 'Es el libro que le regalaría a cualquiera que ande sin tiempo.', 'amarillo')
  ]
  return { libros, notas }
}
