export interface IssuedTicketLink {
  codigo: string;
  placa: string;
  idVaga: string;
  horaEntradaFormatada: string;
}

const STORAGE_KEY = "estacionamento.tickets.v1";

function isIssuedTicketLink(value: unknown): value is IssuedTicketLink {
  if (
    typeof value !== "object" ||
    value === null ||
    !("codigo" in value) ||
    !("placa" in value) ||
    !("idVaga" in value) ||
    !("horaEntradaFormatada" in value)
  ) {
    return false;
  }

  return (
    typeof value.codigo === "string" &&
    typeof value.placa === "string" &&
    typeof value.idVaga === "string" &&
    typeof value.horaEntradaFormatada === "string"
  );
}

function readTickets(): IssuedTicketLink[] {
  let storedValue: string | null;
  try {
    storedValue = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    throw new Error("O armazenamento local não está disponível neste navegador.");
  }

  if (!storedValue) {
    return [];
  }

  let parsedValue: unknown;
  try {
    parsedValue = JSON.parse(storedValue);
  } catch {
    throw new Error("Os tickets salvos neste navegador não puderam ser lidos.");
  }

  if (!Array.isArray(parsedValue) || !parsedValue.every(isIssuedTicketLink)) {
    throw new Error("Os tickets salvos neste navegador estão em formato inválido.");
  }

  return parsedValue;
}

function writeTickets(tickets: IssuedTicketLink[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    throw new Error("Não foi possível salvar o ticket neste navegador.");
  }
}

export function saveIssuedTicket(ticket: IssuedTicketLink) {
  const tickets = readTickets().filter(
    (savedTicket) => savedTicket.codigo !== ticket.codigo,
  );
  tickets.push(ticket);
  writeTickets(tickets);
}

export function listIssuedTickets(): IssuedTicketLink[] {
  return readTickets();
}

export function clearIssuedTickets() {
  writeTickets([]);
}

export function findIssuedTicket(codigo: string): IssuedTicketLink | null {
  const normalizedCode = codigo.trim().toUpperCase();
  return (
    readTickets().find(
      (ticket) => ticket.codigo.toUpperCase() === normalizedCode,
    ) ?? null
  );
}

export function removeIssuedTicket(codigo: string) {
  const normalizedCode = codigo.trim().toUpperCase();
  const tickets = readTickets().filter(
    (ticket) => ticket.codigo.toUpperCase() !== normalizedCode,
  );
  writeTickets(tickets);
}
