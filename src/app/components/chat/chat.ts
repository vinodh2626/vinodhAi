
import { Component, signal, inject, OnInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Gemini } from '../../services/gemini';
import { marked } from 'marked';



interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface ChatSession {
  id: number;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

@Component({
  selector: 'app-chat',
  imports: [FormsModule],
  templateUrl: './chat.html',
  styleUrl: './chat.scss'
})
export class Chat implements OnInit, OnDestroy {

  formatMessage(text: string): string {
    return marked.parse(text, {
      async: false,
      breaks: true
    });
  }

  copyMessage(text: string) {
  navigator.clipboard.writeText(text)
    .then(() => {
      console.log('Message copied!');
    })
    .catch(error => {
      console.error('Copy failed:', error);
    });
}

  private gemini = inject(Gemini);

  userMessage = signal('');

  inputHeight = signal(30);

  inputHasOverflow = signal(false);

  messages = signal<ChatMessage[]>([]);

  chats = signal<ChatSession[]>([]);

  activeChatId = signal<number | null>(null);

  isLoading = signal(false);

  private typingTimer: ReturnType<typeof setInterval> | null = null;

  private storageKey = 'gemini-chat-history';

  ngOnInit() {
    this.loadChats();
  }

  ngOnDestroy() {
    this.clearTypingTimer();
  }

  // Load chats from LocalStorage
  loadChats() {
    try {
      const savedChats = localStorage.getItem(this.storageKey);

      if (savedChats) {
        this.chats.set(JSON.parse(savedChats));
      }
    } catch (error) {
      console.error('Unable to load chat history:', error);
    }
  }

  // Save chats to LocalStorage
  saveToStorage() {
    localStorage.setItem(
      this.storageKey,
      JSON.stringify(this.chats())
    );
  }

  // Create or update chat
  saveChat() {
    const currentMessages = this.messages();

    if (!currentMessages.length) return;

    const currentId = this.activeChatId();

    if (currentId === null) {

      const newId = Date.now();

      const firstMessage = currentMessages.find(
        message => message.role === 'user'
      );

      const newChat: ChatSession = {
        id: newId,
        title: firstMessage?.text.slice(0, 35) || 'New Chat',
        messages: [...currentMessages],
        updatedAt: Date.now()
      };

      this.activeChatId.set(newId);

      this.chats.update(old => [newChat, ...old]);

    } else {

      this.chats.update(old =>
        old.map(chat =>
          chat.id === currentId
            ? {
              ...chat,
              messages: [...currentMessages],
              updatedAt: Date.now()
            }
            : chat
        )
      );

      // Move updated chat to top
      this.chats.update(old =>
        [...old].sort((a, b) => b.updatedAt - a.updatedAt)
      );
    }

    this.saveToStorage();
  }

  // Send message to Gemini
  sendMessage() {

    const message = this.userMessage().trim();

    if (!message || this.isLoading()) return;

    this.messages.update(old => [
      ...old,
      { role: 'user', text: message }
    ]);

    this.userMessage.set('');
    this.resetInputSize();

    this.isLoading.set(true);

    // Save user message immediately
    this.saveChat();
    console.log(message, 'chat 123 ', this.gemini)
    this.gemini.sendMessage(message).subscribe({

      next: response => {

        this.messages.update(old => [
          ...old,
          { role: 'assistant', text: '' }
        ]);

        const messageIndex = this.messages().length - 1;

        this.typeMessage(response.reply, messageIndex);
      },

      error: error => {

        console.error('Gemini API Error:', error);

        const errorMessage =
          error.error?.error ||
          'Something went wrong. Please try again.';

        this.messages.update(old => [
          ...old,
          { role: 'assistant', text: errorMessage }
        ]);

        this.isLoading.set(false);

        this.saveChat();
      }
    });
  }

  resizeInput(event: Event) {
    const textarea = event.target;

    if (!(textarea instanceof HTMLTextAreaElement)) return;

    const maxHeight = 74;
    textarea.style.height = 'auto';
    const scrollHeight = textarea.scrollHeight;
    const height = Math.min(scrollHeight, maxHeight);

    textarea.style.height = `${height}px`;
    this.inputHeight.set(height);
    this.inputHasOverflow.set(scrollHeight > maxHeight);
  }

  private resetInputSize() {
    this.inputHeight.set(30);
    this.inputHasOverflow.set(false);
  }

  // Word-by-word typing animation
  typeMessage(fullText: string, messageIndex: number) {

    let index = 0;

    this.clearTypingTimer();

    this.typingTimer = setInterval(() => {

      if (index < fullText.length) {

        const character = fullText[index];

        this.messages.update(old => {
          const updated = [...old];

          if (!updated[messageIndex]) return updated;

          updated[messageIndex] = {
            ...updated[messageIndex],
            text: updated[messageIndex].text + character
          };

          return updated;
        });

        index++;

      } else {

        this.clearTypingTimer();

        this.isLoading.set(false);

        // Save completed Gemini response
        this.saveChat();
      }

    }, 18);
  }

  clearTypingTimer() {
    if (this.typingTimer) {
      clearInterval(this.typingTimer);
      this.typingTimer = null;
    }
  }

  // Open old conversation
  openChat(id: number) {

    if (this.isLoading()) return;

    const selectedChat = this.chats().find(
      chat => chat.id === id
    );

    if (!selectedChat) return;

    this.activeChatId.set(id);

    this.messages.set([...selectedChat.messages]);

    this.userMessage.set('');
    this.resetInputSize();
  }

  // Start new conversation
  newChat() {

    if (this.isLoading()) return;

    this.activeChatId.set(null);

    this.messages.set([]);

    this.userMessage.set('');
    this.resetInputSize();
  }

  // Delete individual conversation
  deleteChat(id: number, event: Event) {

    event.stopPropagation();

    if (this.activeChatId() === id && this.isLoading()) return;

    this.chats.update(old =>
      old.filter(chat => chat.id !== id)
    );

    if (this.activeChatId() === id) {
      this.activeChatId.set(null);
      this.messages.set([]);
    }

    this.saveToStorage();
  }

  // Enter key support
  handleEnter(event: Event) {
    const keyboardEvent = event as KeyboardEvent;

    if (keyboardEvent.shiftKey) return;

    event.preventDefault();

    this.sendMessage();
  }
}
