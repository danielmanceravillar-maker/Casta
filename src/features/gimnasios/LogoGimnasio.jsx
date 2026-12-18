// Logo del gimnasio (o su inicial si aún no tiene)
export default function LogoGimnasio({ g, tam = 'h-11 w-11', texto = 'text-lg' }) {
  if (g?.logo_url) return <img src={g.logo_url} alt="" className={`${tam} shrink-0 rounded-xl bg-fondo object-cover`} />
  return <span className={`grid ${tam} shrink-0 place-items-center rounded-xl bg-oro/15 font-titulo ${texto} font-bold text-oro`}>{g?.nombre?.[0]?.toUpperCase() ?? '?'}</span>
}
