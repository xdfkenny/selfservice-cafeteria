export interface Announcement {
  id: string
  text: Record<string, string>
  type: 'info' | 'warning' | 'promotion'
  createdAt: string
}

export const mockAnnouncements: Announcement[] = [
  {
    id: 'ann-001',
    text: {
      en: 'This week special: Pabellón Criollo at a 15% discount!',
      es: '¡Especial de la semana: Pabellón Criollo con 15% de descuento!',
      zh: '本周特惠：克里奥尔拼盘享15%折扣！',
      fr: 'Spécial de la semaine : Pabellón Criollo à 15% de réduction !',
    },
    type: 'promotion',
    createdAt: '2025-11-10T08:00:00.000Z',
  },
  {
    id: 'ann-002',
    text: {
      en: 'School cafeteria will close at 2:00 PM on Friday for maintenance.',
      es: 'La cafetería escolar cerrará a las 2:00 PM el viernes por mantenimiento.',
      zh: '学校食堂将于周五下午2点关闭进行维护。',
      fr: 'La cafétéria fermera à 14h00 vendredi pour maintenance.',
    },
    type: 'warning',
    createdAt: '2025-11-12T09:30:00.000Z',
  },
  {
    id: 'ann-003',
    text: {
      en: 'New vegan options available! Try our Quinoa Bowl and Vegan Arepa.',
      es: '¡Nuevas opciones veganas disponibles! Prueba nuestro Bowl de Quinoa y Arepa Vegana.',
      zh: '新的素食选项已上线！尝尝我们的藜麦碗和素食玉米饼。',
      fr: 'Nouvelles options véganes disponibles ! Essayez notre Bol de Quinoa et Arepa Végane.',
    },
    type: 'info',
    createdAt: '2025-11-08T10:00:00.000Z',
  },
  {
    id: 'ann-004',
    text: {
      en: 'Recharge your balance and get 10% extra credit until the end of the month!',
      es: '¡Recarga tu saldo y obtén un 10% extra hasta fin de mes!',
      zh: '充值余额即可获得额外10%积分，活动持续到月底！',
      fr: 'Rechargez votre solde et obtenez 10% de crédit supplémentaire jusqu\'à la fin du mois !',
    },
    type: 'promotion',
    createdAt: '2025-11-15T07:00:00.000Z',
  },
  {
    id: 'ann-005',
    text: {
      en: 'Reminder: Nut-free zone at tables 1-4 for students with allergies.',
      es: 'Recordatorio: Zona libre de nueces en las mesas 1-4 para estudiantes con alergias.',
      zh: '提醒：1-4号桌为无坚果区，供过敏学生使用。',
      fr: 'Rappel : Zone sans noix aux tables 1-4 pour les élèves allergiques.',
    },
    type: 'warning',
    createdAt: '2025-11-14T11:00:00.000Z',
  },
]

export function getMockAnnouncements(): Announcement[] {
  return mockAnnouncements
}
