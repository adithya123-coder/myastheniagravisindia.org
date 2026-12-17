import { firestoreDB } from '@/lib/firebase/db'

export async function GET() {
  const result = await firestoreDB.find({
    collection: 'class-packages',
    where: { active: { equals: true } },
    sort: 'price',
    limit: 50,
  })
  return Response.json({
    packages: result.docs.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      price: item.price,
      duration: item.duration,
      timing: item.timing,
    })),
  }, { headers: { 'Cache-Control': 'no-store' } })
}
