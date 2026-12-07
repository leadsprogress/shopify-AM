import JournalDetail from '../../journal-detail';
export const dynamic='force-dynamic';
export default async function JournalPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <JournalDetail slug={decodeURIComponent(slug)}/>}
