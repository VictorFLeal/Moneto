import {
  Briefcase, Car, Clapperboard, GraduationCap, HeartPulse, House, Laptop, Package, Shirt, ShoppingCart, Wallet,
} from 'lucide-react'

const icons = {
  Alimentação: ShoppingCart,
  Transporte: Car,
  Moradia: House,
  Saúde: HeartPulse,
  Educação: GraduationCap,
  Lazer: Clapperboard,
  Tecnologia: Laptop,
  Vestuário: Shirt,
  Salário: Wallet,
  Freelance: Briefcase,
}

export default function CategoryIcon({ name }) {
  const Icon = icons[name] || Package
  return <span className="category-icon" aria-hidden="true"><Icon size={18} /></span>
}
