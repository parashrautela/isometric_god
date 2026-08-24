import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import {
  AI_TOOL_DEFINITIONS,
  describeSystemPrompt,
  summarizeScene,
  AiAction,
} from '@/lib/isometric/ai-tools';
import { Shape } from '@/lib/isometric/types';

interface MessageTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequestBody {
  message: string;
  history?: MessageTurn[];
  shapes?: Shape[];
  selectedShapeIds?: string[];
  imageUrl?: string;
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      return NextResponse.json(
        {
          error:
            'OPENAI_API_KEY is not configured. Please add OPENAI_API_KEY=sk-... to your .env.local file.',
        },
        { status: 500 }
      );
    }

    const body = (await req.json()) as ChatRequestBody;
    const { message = '', history = [], shapes = [], selectedShapeIds = [], imageUrl } = body;

    if ((!message || message.trim() === '') && !imageUrl) {
      return NextResponse.json({ error: 'Message or image cannot be empty.' }, { status: 400 });
    }

    const openai = new OpenAI({ apiKey });

    // Build system prompt with scene snapshot
    const sceneSummary = summarizeScene(shapes, selectedShapeIds);
    const systemPrompt = `${describeSystemPrompt()}\n\n### Current Canvas Scene Summary:\n${sceneSummary}`;

    // Format conversation history (limit to last 6 turns to keep context fast and cheap)
    const recentHistory: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = history
      .slice(-6)
      .map((h) => ({
        role: h.role as 'user' | 'assistant',
        content: h.content,
      }));

    // Format the latest user message (multimodal with image if provided)
    const promptText = message.trim() || 'Please analyze this reference image and recreate or translate it into 3D isometric shapes on the canvas.';
    const latestUserMessage: OpenAI.Chat.Completions.ChatCompletionMessageParam = imageUrl
      ? {
          role: 'user',
          content: [
            { type: 'text', text: promptText },
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
                detail: 'auto',
              },
            },
          ],
        }
      : {
          role: 'user',
          content: promptText,
        };

    // Start with system prompt + history + the latest user prompt
    const conversationMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...recentHistory,
      latestUserMessage,
    ];

    const collectedActions: AiAction[] = [];
    let finalReply = '';
    let iterations = 0;
    const maxIterations = 8;

    while (iterations < maxIterations) {
      iterations++;

      // Force the model to act on the first turn instead of letting it opt
      // into a purely conversational reply (OpenAI defaults to tool_choice:
      // 'auto', which lets the model skip tools entirely for anything it
      // finds ambiguous — e.g. "recreate this image" — and just explain
      // steps in prose instead of calling create_shape itself). Once it has
      // made at least one tool call this turn, later iterations go back to
      // 'auto' so it can wrap up with a final text reply.
      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: conversationMessages,
        tools: AI_TOOL_DEFINITIONS,
        tool_choice: iterations === 1 ? 'required' : 'auto',
        max_tokens: 2048,
      });

      const choice = response.choices[0];
      if (!choice) break;

      const choiceMessage = choice.message;

      // Check for tool calls
      if (choiceMessage.tool_calls && choiceMessage.tool_calls.length > 0) {
        // Collect tool calls
        for (const toolCall of choiceMessage.tool_calls) {
          if (toolCall.type === 'function') {
            try {
              const parsedArgs = JSON.parse(toolCall.function.arguments || '{}');
              collectedActions.push({
                type: toolCall.function.name as AiAction['type'],
                params: parsedArgs,
              });
            } catch (err) {
              console.error('Failed to parse tool call arguments:', err);
            }
          }
        }

        // Append assistant's response with tool calls to conversation history
        conversationMessages.push(choiceMessage);

        // Append synthetic tool result messages for each tool call
        for (const toolCall of choiceMessage.tool_calls) {
          conversationMessages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: 'ok',
          });
        }
      } else {
        // Model returned final text reply
        if (choiceMessage.content) {
          finalReply = choiceMessage.content.trim();
        }
        break;
      }
    }

    if (!finalReply) {
      if (collectedActions.length > 0) {
        finalReply = `Applied ${collectedActions.length} action${collectedActions.length === 1 ? '' : 's'} to the canvas.`;
      } else {
        finalReply = "I've reviewed your request.";
      }
    }

    return NextResponse.json({
      reply: finalReply,
      actions: collectedActions,
    });
  } catch (error: any) {
    console.error('API /api/chat error:', error);
    const errorMessage =
      error?.message || error?.error?.message || 'An unexpected error occurred while communicating with OpenAI.';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
