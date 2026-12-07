import type { Metadata } from "next"; import "./globals.css";
export const metadata: Metadata={title:"Amulya Medicals | Care for every day",description:"The Amulya Medicals pharmacy storefront. Explore our catalog and manage your healthcare essentials.",icons:{icon:"/favicon.ico",apple:"/apple-touch-icon.png"}};
export default function RootLayout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
