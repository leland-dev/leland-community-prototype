// A person's avatar on the admin pages. About half of the mock people have a
// profile photo; everyone else gets the initials circle.
import pic1 from "../../assets/profile photos/pic-1.png";
import pic4 from "../../assets/profile photos/pic-4.png";
import pic6 from "../../assets/profile photos/pic-6.png";
import pic7 from "../../assets/profile photos/pic-7.png";
import pic10 from "../../assets/profile photos/pic-10.png";
import pic12 from "../../assets/profile photos/pic-12.png";
import pic13 from "../../assets/profile photos/pic-13.png";
import pic14 from "../../assets/profile photos/pic-14.png";
import pic2 from "../../assets/profile photos/pic-2.png";
import pic5 from "../../assets/profile photos/pic-5.png";
import pic8 from "../../assets/profile photos/pic-8.png";
import pic11 from "../../assets/profile photos/pic-11.png";
import pic3 from "../../assets/profile photos/pic-3.png";
import pic9 from "../../assets/profile photos/pic-9.png";

const PHOTOS: Record<string, string> = {
  "Selin Kaya": pic2,
  "Mateo Okafor": pic5,
  "Kofi Mensah": pic8,
  "Zoe Abernathy": pic11,
  "Imani Bekele": pic3,
  "Noor Haddad": pic9,
  "Quentin Sato": pic1,
  "Paloma Reyes": pic4,
  "Jalen Underwood": pic6,
  "Lucía Ferrand": pic7,
  "Leila Navarro": pic10,
  "Gideon Larkspur": pic12,
  "Anya Petrov": pic13,
  "Emmett Hawthorne": pic14,
};

const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("");

export function Avatar({
  name,
  size = 36,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const photo = PHOTOS[name];
  const box = { width: size, height: size };
  return photo ? (
    <img
      src={photo}
      alt=""
      style={box}
      className={`shrink-0 rounded-full object-cover ${className}`}
    />
  ) : (
    <span
      aria-hidden
      style={{ ...box, fontSize: Math.max(8, Math.round(size / 3)) }}
      className={`flex shrink-0 items-center justify-center rounded-full bg-[#ececec] font-semibold leading-none text-gray-light ${className}`}
    >
      {initials(name)}
    </span>
  );
}
