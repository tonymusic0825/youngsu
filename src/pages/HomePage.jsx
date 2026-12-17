import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import About from '../components/About'
import FeaturedProjects from '../components/FeaturedProjects'
import Footer from '../components/Footer'

// Everything that used to be in App.jsx
export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <About />
        <FeaturedProjects />
      </main>
      <Footer />
    </>
  )
}
