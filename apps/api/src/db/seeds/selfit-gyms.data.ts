export interface SeedGym {
  slug: string;
  name: string;
  address: string | null;
  neighborhood: string | null;
  city: string;
  state: string;
  zipCode: string | null;
  latitude: number | null;
  longitude: number | null;
  openingHours: { weekdays: string | null; saturday: string | null; sunday: string | null; summary: string[] } | null;
  source: string;
  sourceUrl: string;
  lastVerifiedAt: string;
}

export const SELFIT_SAO_LUIS_GYMS: SeedGym[] = [
  {
    "slug": "selfit-anil",
    "name": "Selfit Anil",
    "address": "Av. Edson Brandão, S/N",
    "neighborhood": "Anil",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.553341789,
    "longitude": -44.249984118,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábados e feriados: 08:00 às 18:00 ",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/anil",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-anil-ii",
    "name": "Selfit Anil II",
    "address": "Av. Casemiro Júnior, S/N",
    "neighborhood": "Anil",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.55119138,
    "longitude": -44.243092624,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        ""
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/anil-ii",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-anjo-da-guarda",
    "name": "Selfit Anjo Da Guarda",
    "address": "Av. dos Portugueses, 100",
    "neighborhood": "Anjo da Guarda",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.56514487038131,
    "longitude": -44.3319875057615,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda à Sexta: 05:00 às 23:00",
        "Sábados e Feriados: 08:00 às 18:00",
        "Domingos: 08:00 as 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/anjo-da-guarda",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-aririzal",
    "name": "Selfit Aririzal",
    "address": "Rua Aririzal, 1145",
    "neighborhood": "Cohama",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.513169327,
    "longitude": -44.241166008,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábados e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/aririzal",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-bairro-de-fatima",
    "name": "Selfit Bairro De Fátima",
    "address": "Av. Kennedy, 1614",
    "neighborhood": "Fátima",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.5423416515130413,
    "longitude": -44.28181512912657,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda à Sexta: 05:00 às 23:00",
        "Sábados e Feriados: 08:00 às 18:00",
        "Domingos: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/bairro-de-fatima",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-bairro-de-fatima-ii",
    "name": "Selfit Bairro De Fátima II",
    "address": "Av. Guaxenduba, 1494",
    "neighborhood": "Fatima",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.54207,
    "longitude": -44.28421,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        ""
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/bairro-de-fatima-ii",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-barramar",
    "name": "Selfit Barramar",
    "address": "Av. dos Holandeses, quadra 38",
    "neighborhood": "Quintas do Calhau",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.489751279,
    "longitude": -44.249967042,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        ""
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/barramar",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-boulevard-tropical",
    "name": "Selfit Boulevard Tropical",
    "address": "Avenida Coronel Colares Moreira, 400",
    "neighborhood": "Jardim Renascença",
    "city": "São Luís",
    "state": "MA",
    "zipCode": "65.071-380",
    "latitude": -2.501101407,
    "longitude": -44.28666344,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábados e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/boulevard-tropical",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-cidade-operaria",
    "name": "Selfit Cidade Operária",
    "address": "R. 205 Unidade 205, 15",
    "neighborhood": "Cidade Operária",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.580921643,
    "longitude": -44.200946778,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        ""
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/cidade-operaria",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-cohafuma",
    "name": "Selfit Cohafuma",
    "address": "Av. Jerônimo de Albuquerque, 61",
    "neighborhood": "Cohafuma",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.507693922,
    "longitude": -44.264390244,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábados e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/cohafuma",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-cohama",
    "name": "Selfit Cohama",
    "address": "Av. Jerônimo de Albuquerque, 500",
    "neighborhood": "Cohama",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.522154063,
    "longitude": -44.246501759,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábado s e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/cohama",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-cohatrac",
    "name": "Selfit Cohatrac",
    "address": "Av. Sen. Costa Rodrigues, 1012",
    "neighborhood": "Cohatrac",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.542378613,
    "longitude": -44.210134916,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        ""
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/cohatrac",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-daniel-de-la-touche",
    "name": "Selfit Daniel De La Touche",
    "address": "Av Daniel de La Touche, 1",
    "neighborhood": "Cohama",
    "city": "São Luís",
    "state": "MA",
    "zipCode": "65.074-115",
    "latitude": -2.495078845,
    "longitude": -44.239039964,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábados e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/daniel-de-la-touche",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-forquilha",
    "name": "Selfit Forquilha",
    "address": "Estrada da Maioba, 20",
    "neighborhood": "Forquilha",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.552650573,
    "longitude": -44.214603297,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábados e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/forquilha",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-golden-shopping-calhau",
    "name": "Selfit Golden Shopping",
    "address": "Avenida dos Holandeses, 200",
    "neighborhood": "Calhau",
    "city": "São Luís",
    "state": "MA",
    "zipCode": "60.160-196",
    "latitude": -2.490252599,
    "longitude": -44.264008078,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábados e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/golden-shopping-calhau",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-jardim-america",
    "name": "Selfit Jardim América",
    "address": "Av. Quatro, S/N",
    "neighborhood": "Cidade Olímpica",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.5842325,
    "longitude": -44.18844,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        ""
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/jardim-america",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-joao-paulo",
    "name": "Selfit João Paulo",
    "address": "Av. João Pessoa, 379A",
    "neighborhood": "Filipinho",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.550330074,
    "longitude": -44.264408608,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábados e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/joao-paulo",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-mangueirao",
    "name": "Selfit Mangueirão",
    "address": "Rua Chile, 336",
    "neighborhood": "Olho D'agua",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.4969006,
    "longitude": -44.2195181,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        ""
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/mangueirao",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-olho-dagua",
    "name": "Selfit Olho D'Água I",
    "address": "Av. São Luís Rei de França, 17",
    "neighborhood": "Jardim Libanês",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.492340406,
    "longitude": -44.22977207,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábados e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/olho-dagua",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-olho-dagua-ii",
    "name": "Selfit Olho D'Água II",
    "address": "Av. Conselheiro Hílton Rodrigues, 9012",
    "neighborhood": "Calhau",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.484669546,
    "longitude": -44.221011727,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00 ",
        "Sábados e feriados: 08:00 às 18:00 ",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/olho-dagua-ii",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-parque-vitoria",
    "name": "Selfit Parque Vitória",
    "address": "Estrada da Vitória, 114",
    "neighborhood": "Novo Cohatrac",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.5191682849462387,
    "longitude": -44.21245594976597,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        ""
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/parque-vitoria",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-sao-luis-centro",
    "name": "Selfit São Luís Centro",
    "address": "R. das Cajazeiras, 147",
    "neighborhood": "Centro",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.536324933,
    "longitude": -44.295226011,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        ""
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/sao-luis-centro",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-sao-luis-shopping",
    "name": "Selfit São Luís Shopping",
    "address": "Av. Prof. Carlos Cunha, 100",
    "neighborhood": "Jacaraty",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.510624935,
    "longitude": -44.28549937,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:30 às 23:00",
        "Sábados e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/sao-luis-shopping",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-sao-raimundo",
    "name": "Selfit São Raimundo",
    "address": "Av. da Saudade, 434",
    "neighborhood": "São Raimundo",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.595075868550779,
    "longitude": -44.21712948961154,
    "openingHours": {
      "weekdays": "05:30 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        ""
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/sao-raimundo",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-tirirical",
    "name": "Selfit Tirirical",
    "address": "Av. Lourenço Vieira da Silva, 2.363",
    "neighborhood": "Jd. São Cristóvão II",
    "city": "São Luís",
    "state": "MA",
    "zipCode": null,
    "latitude": -2.573994192,
    "longitude": -44.21305571,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábados e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/tirirical",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  },
  {
    "slug": "selfit-turu",
    "name": "Selfit Turu",
    "address": "Av. São Luís Rei de França, 140",
    "neighborhood": "Turu",
    "city": "São Luís",
    "state": "MA",
    "zipCode": "65.065-470",
    "latitude": -2.527965247,
    "longitude": -44.22602006,
    "openingHours": {
      "weekdays": "05:00 - 23:00",
      "saturday": "08:00 - 18:00",
      "sunday": "08:00 - 14:00",
      "summary": [
        "Segunda a sexta: 05:00 às 23:00",
        "Sábados e feriados: 08:00 às 18:00",
        "Domingo: 08:00 às 14:00"
      ]
    },
    "source": "selfit-official-site-verified",
    "sourceUrl": "https://www.selfitacademias.com.br/academias/maranhao/sao-luis/turu",
    "lastVerifiedAt": "2026-12-30T13:20:00Z"
  }
];
