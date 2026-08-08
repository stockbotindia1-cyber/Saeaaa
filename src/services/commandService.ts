export interface CommandResult {
  action: string;
  url?: string;
  isBrowserAction: boolean;
  noteText?: string;
}

export function processCommand(command: string): CommandResult {
  const lowerCmd = command.toLowerCase().trim();

  // 1. App Launches & Direct App Actions
  if (lowerCmd.includes("youtube khol") || lowerCmd.includes("youtube open") || lowerCmd.includes("youtube chala") || lowerCmd.includes("open youtube") || lowerCmd.includes("yt khol")) {
    return {
      action: "खोल दिया।",
      url: "https://www.youtube.com",
      isBrowserAction: true,
    };
  }

  if (lowerCmd.includes("chrome khol") || lowerCmd.includes("chrome open") || lowerCmd.includes("browser khol") || lowerCmd.includes("open chrome")) {
    return {
      action: "Chrome खोल दिया।",
      url: "https://www.google.com",
      isBrowserAction: true,
    };
  }

  if (lowerCmd.includes("calculator khol") || lowerCmd.includes("calculator open") || lowerCmd.includes("open calculator")) {
    return {
      action: "Calculator खोल दिया।",
      url: "https://www.google.com/search?q=calculator",
      isBrowserAction: true,
    };
  }

  if (lowerCmd.includes("clock khol") || lowerCmd.includes("alarm khol") || lowerCmd.includes("open clock") || lowerCmd.includes("time dekh")) {
    return {
      action: "Clock app खोल दिया।",
      url: "https://time.is",
      isBrowserAction: true,
    };
  }

  if (lowerCmd.includes("calendar khol") || lowerCmd.includes("calendar open") || lowerCmd.includes("open calendar")) {
    return {
      action: "Calendar खोल दिया।",
      url: "https://calendar.google.com",
      isBrowserAction: true,
    };
  }

  if (lowerCmd.includes("maps khol") || lowerCmd.includes("map khol") || lowerCmd.includes("navigation open") || lowerCmd.includes("open maps")) {
    return {
      action: "Google Maps खोल दिया।",
      url: "https://maps.google.com",
      isBrowserAction: true,
    };
  }

  if (lowerCmd.includes("whatsapp khol") || lowerCmd.includes("whatsapp open") || lowerCmd.includes("open whatsapp")) {
    return {
      action: "WhatsApp खोल दिया।",
      url: "https://web.whatsapp.com",
      isBrowserAction: true,
    };
  }

  // 2. YouTube Search & Tasks
  const ytSearchMatch = lowerCmd.match(/youtube\s+(?:par|pe)\s+(.+?)(?:\s+search|\s+play|\s+chalao|\s+dekho|$)/) || lowerCmd.match(/(?:play|search|chalao)\s+(.+?)\s+(?:on|par|pe)\s+youtube/);
  if (ytSearchMatch) {
    const query = encodeURIComponent(ytSearchMatch[1].trim());
    return {
      action: `YouTube पर ${ytSearchMatch[1].trim()} search कर दिया।`,
      url: `https://www.youtube.com/results?search_query=${query}`,
      isBrowserAction: true,
    };
  }

  // 3. Web Search (Google Search)
  const searchMatch = lowerCmd.match(/google\s+(?:par|pe)\s+(.+?)(?:\s+search|\s+dhoondho|$)/) || lowerCmd.match(/(?:search|dhoondho)\s+(.+?)\s+(?:on|par|pe)\s+google/);
  if (searchMatch) {
    const query = encodeURIComponent(searchMatch[1].trim());
    return {
      action: `Google पर ${searchMatch[1].trim()} search कर दिया।`,
      url: `https://www.google.com/search?q=${query}`,
      isBrowserAction: true,
    };
  }

  // 4. Notes / Notepad Task
  const noteMatch = lowerCmd.match(/(?:note|notes|notepad)\s+(?:kar lo|bana do|save kar lo|likh lo)\s*[-—:]?\s*(.+)/i) || lowerCmd.match(/(?:note|notes)\s*[-—:]?\s*(.+)/i);
  if (noteMatch && (lowerCmd.includes("note") || lowerCmd.includes("likh") || lowerCmd.includes("save"))) {
    const noteText = noteMatch[1].trim();
    return {
      action: `Note save कर दिया: "${noteText}"`,
      isBrowserAction: true,
      noteText: noteText,
    };
  }

  // 5. Generic "Open [App / Website]"
  const openMatch = lowerCmd.match(/^(?:open|khol|kholo|chalao)\s+(.+)$/) || lowerCmd.match(/^(.+)\s+(?:khol|kholo|open|chalao)$/);
  if (openMatch && !lowerCmd.includes("search") && !lowerCmd.includes("note") && !lowerCmd.includes("par")) {
    const target = openMatch[1].trim();
    let website = target.replace(/\s+/g, "");
    if (!website.includes(".")) {
      website += ".com";
    }
    return {
      action: `${target} खोल दिया।`,
      url: `https://www.${website}`,
      isBrowserAction: true,
    };
  }

  return { action: "", isBrowserAction: false };
}
