/* © 2025-2026 Ayush Shaw. All rights reserved. */
/*
   data.js: YOUR EDITABLE CONTENT
   ---------------------------------------------------------
   Change the text in this file, save it, and refresh the browser.
   Rules: keep the quotes "..." around text, and a comma , after
   every item that has another item after it.
*/

window.PORTFOLIO_DATA = {

  /* -------------------------------------------------------
     PROJECTS
     status: "live" | "hardware" | "dev" (in development) | "award"
     github / live: leave "" if there is no link
     ------------------------------------------------------- */
  projects: [
    {
      icon: "☀️",
      name: "Suryantra",
      status: "hardware",
      tags: ["Hardware", "SIH 2026", "Automation"],
      desc: "My 2nd hardware project: an agarbatti (incense stick) drying & packaging machine. We also built a software version to control the machine hands-free.",
      github: "https://github.com/veridianbankin-maker/suryantra",
      live: "https://suryantra.base44.app/",
    },
    {
      icon: "📦",
      name: "PackSmart AI",
      status: "live",
      tags: ["AI", "SIH 2026", "Web App"],
      desc: "An AI assistant for packaging. It answers packaging questions for different fruits, vegetables and foods. Built during SIH 2026, and we're improving it.",
      github: "",
      live: "https://packsmart-ai.base44.app/",
    },
    {
      icon: "🏦",
      name: "Veridian Bank",
      status: "live",
      tags: ["FinTech", "Security", "Team project"],
      desc: "A banking software system built with my friends: paperless, highly secured and packed with features.",
      github: "https://github.com/veridianbankin-maker/veridian-bank",
      live: "https://veridian-bank.base44.app/",
    },
    {
      icon: "🔧",
      name: "Electronics Repair Service Management System",
      status: "live",
      tags: ["College project", "Management system"],
      desc: "Manages electronic repair requests, service records and customers for a repair centre.",
      github: "https://github.com/Ayush280807/Electronics-Repair-Service-Management-System",
      live: "",
    },
    {
      icon: "🚗",
      name: "Smart Autonomous Robotic Car",
      status: "award",
      tags: ["Robotics", "Hardware", "🏆 1st Prize"],
      desc: "A prototype autonomous car my team built for our college TechFest. It won 1st prize, and with more work it could be used in many places.",
      github: "",
      live: "",
    },
    {
      icon: "🧤",
      name: "Guardian Glove",
      status: "dev",
      tags: ["Women safety", "Wearable", "In progress"],
      desc: "A wearable safety glove for women. I'm building it right now; updates coming soon!",
      github: "",
      live: "",
    },
  ],

  /* -------------------------------------------------------
     TROPHY ROOM (medals and prizes)
     ------------------------------------------------------- */
  trophies: {
    event: "Bits to Bytes 2K26: College Fest",
    items: [
      { icon: "🥇", label: "Gold", count: 3 },
      { icon: "🥈", label: "Silver", count: 2 },
      { icon: "🥉", label: "Bronze", count: 1 },
      { icon: "🏆", label: "Trophy", count: 1 },
    ],
    other: [
      { icon: "🥇", label: "1st Prize: TechFest (Smart Autonomous Robotic Car)" },
      { icon: "🏆", label: "Best Overall Performer of the Year: School, 2014–15" },
      { icon: "🎨", label: "Many 1st Prizes: School drawing competitions" },
      { icon: "🥉", label: "Bronze: District-level Karate Competition" },
      { icon: "🥉", label: "3rd Place: SIH 2025 Internal Hackathon (Hardware)" },
    ],
  },

  /* -------------------------------------------------------
     CERTIFICATES (shown as enchanted books)
     ------------------------------------------------------- */
  certificates: [
    { title: "Prompt Engineering", issuer: "Multiple courses", enchant: "Prompting V" },
    { title: "Python Courses", issuer: "Multiple courses", enchant: "Python IV" },
    { title: "AI Tools & Claude Workshop", issuer: "be10X", enchant: "AI Tools III" },
    { title: "Generative AI Mastermind", issuer: "Outskill", enchant: "GenAI III" },
    { title: "Building Production Apps with Firebase & AI", issuer: "Google Developer Groups", enchant: "Firebase II" },
    { title: "Progressive Web Apps (PWA) for Beginners", issuer: "Cursa", enchant: "PWA I" },
    { title: "QuizOff 2026", issuer: "Unstop", enchant: "Quick Wit II" },
    { title: "TechFest Certificate", issuer: "College TechFest", enchant: "Robotics I" },
    { title: "SIH 2025 Internal Hackathon", issuer: "College (Hardware track)", enchant: "Hardware II" },
    { title: "Workshops & Seminars", issuer: "College", enchant: "Curiosity ∞" },
  ],

  /* -------------------------------------------------------
     ACHIEVEMENTS ROADMAP (step by step)
     status: "done" | "progress" | "locked" | "final"
     Keep them in order. Change "locked" -> "done" when you finish one!
     link: optional { label, url } shown as a button on the card
     ------------------------------------------------------- */
  achievements: [
    { icon: "🏆", title: "Best Overall Performer", desc: "Named Best Overall Performer of the Year at my school.", when: "2014–15", status: "done" },
    { icon: "🎨", title: "Drawing Champion", desc: "Won many 1st prizes in drawing competitions during my school years.", when: "School", status: "done" },
    { icon: "🥋", title: "Karate: District Bronze", desc: "Trained in karate and won a bronze medal at a district-level competition.", when: "School", status: "done" },
    { icon: "🏫", title: "Event Crew", desc: "Member of my school's events team. Helped plan and run school events.", when: "School", status: "done" },
    { icon: "🎓", title: "New World: B.Tech", desc: "Started B.Tech at Techno Bengal Institute of Technology (MAKAUT).", when: "College", status: "done" },
    { icon: "🥉", title: "SIH 2025 Internal Hackathon", desc: "Came 3rd in the hardware section of our internal Smart India Hackathon round.", when: "2025", status: "done" },
    { icon: "🚗", title: "TechFest Champion", desc: "Built a smart autonomous robotic car with my team and won 1st prize in college.", when: "TechFest", status: "done" },
    { icon: "🏦", title: "Veridian Bank", desc: "Built a secure, paperless banking system with my friends.", when: "Project", status: "done", link: { label: "Open live site", url: "https://veridian-bank.base44.app/" } },
    { icon: "🎨", title: "Impulse 2026: Core Committee", desc: "Core committee member and graphic designer for Impulse 2026, my college's cultural fest.", when: "2026", status: "done" },
    { icon: "🏅", title: "Bits to Bytes 2K26", desc: "Won 3 gold, 2 silver and 1 bronze medal, plus a trophy, at the college fest.", when: "2026", status: "done" },
    { icon: "☀️", title: "SIH 2026: Suryantra & PackSmart AI", desc: "Took part in Smart India Hackathon 2026: built the Suryantra machine and PackSmart AI.", when: "2026", status: "done", link: { label: "See projects", url: "#projects" } },
    { icon: "🟢", title: "GDG on Campus: Rookie Team", desc: "Joined the rookie team of Google Developer Group on Campus at my college.", when: "2026", status: "done" },
    { icon: "📣", title: "Campus Crew Ambassador", desc: "Selected as a Campus Ambassador for Campus Crew.", when: "College", status: "done" },
    { icon: "📜", title: "Certificate Collector", desc: "10+ certificates: prompt engineering, Python, GenAI, Firebase & AI, PWA and more.", when: "Ongoing", status: "done", link: { label: "View certificates", url: "#loot" } },
    { icon: "🔧", title: "Electronics Repair Management System", desc: "Built a repair service management system as my college project.", when: "2026", status: "done" },
    { icon: "📘", title: "Semester 3", desc: "2nd year, 3rd semester. Currently grinding through it.", when: "Now", status: "progress" },
    { icon: "🧤", title: "Guardian Glove", desc: "Building a wearable safety glove for women.", when: "Now", status: "progress" },
    { icon: "🧠", title: "Unlock New Skills", desc: "Keep learning: new languages, tools, AI and hardware.", when: "Next", status: "locked" },
    { icon: "💼", title: "Internship Unlocked", desc: "Land internships and learn from real-world work.", when: "Next", status: "locked" },
    { icon: "🐉", title: "Free the End: Dream Job", desc: "The final boss: land my dream job (and keep playing guitar!).", when: "Final goal", status: "final" },
  ],

  /* -------------------------------------------------------
     CONTACT DETAILS ("" hides a row)
     ------------------------------------------------------- */
  contact: {
    phone: "+91 84818 84270",
    whatsapp: "918481884270",          // digits only, with country code ("" hides it)
    email: "ayushshaw280807@gmail.com",
    location: "West Bengal, India",
    college: "Techno Bengal Institute of Technology · MAKAUT",
    availability: "Open to internships, collabs, hackathons & jam sessions 🎸",
  },

  socials: [
    { icon: "🐙", label: "GitHub", url: "https://github.com/Ayush280807" },
    { icon: "𝕏", label: "X (Twitter)", url: "https://x.com/AyushSh50731018" },
    { icon: "📸", label: "Instagram", url: "https://www.instagram.com/ayushyappss/" },
  ],
};
