export type ParsedSchedule = {
  title: string;
  mailSubject: string;
  mailFrom: string;
  location?: string;
  matchedText: string;
  matchedContext: string;
  start: Date;
  end: Date;
  sourceMessageId: string;
  sourceThreadId?: string;
  internetMessageId?: string;
};
