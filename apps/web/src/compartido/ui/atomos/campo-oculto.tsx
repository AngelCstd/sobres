type PropiedadesDeCampoOculto = {
  readonly name: string;
  readonly value: string;
};

export function CampoOculto({ name, value }: PropiedadesDeCampoOculto) {
  return <input type="hidden" name={name} value={value} />;
}
