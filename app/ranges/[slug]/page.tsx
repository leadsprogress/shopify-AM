import Pharmacy from '../../pharmacy';
export default async function RangePage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <Pharmacy shop rangeSlug={slug}/>}
