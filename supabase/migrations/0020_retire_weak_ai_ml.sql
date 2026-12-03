-- LMS: retire weak or duplicate ai-ml seed questions.
-- Run once in the Supabase SQL editor, after 0019. Safe to re-run.
--
-- Part of the ai/ml question bank refresh (question-bank/ai-ml/). Retired, not deleted: deleting a
-- question cascades to lms_question_attempts and would erase users' history. Retired questions are
-- never picked for new sessions and can be restored from admin → questions.
-- The new questions are added separately by importing question-bank/ai-ml/ai-ml-questions.csv in admin.

update public.lms_questions
set status = 'retired'
where domain = 'ai-ml'
  and source = 'seed'
  and status = 'active'
  and text_key in (
    -- what does a train / validation / test split protect you from?
    'what does a train validation test split protect you from',
    -- how would you choose a chunking strategy for a document search system?
    'how would you choose a chunking strategy for a document search system',
    -- what is a neural network layer, in plain words?
    'what is a neural network layer in plain words',
    -- what does it mean to deploy a model to production?
    'what does it mean to deploy a model to production',
    -- what does regularization do to a model?
    'what does regularization do to a model',
    -- what is the role of an activation function in a neural network?
    'what is the role of an activation function in a neural network',
    -- what is the difference between accuracy and f1 score?
    'what is the difference between accuracy and f1 score',
    -- what kinds of personal data should you be careful with when training models?
    'what kinds of personal data should you be careful with when training models',
    -- how would you train a model across multiple gpus, and what bottlenecks do you expect?
    'how would you train a model across multiple gpus and what bottlenecks do you expect',
    -- what is the difference between training data and serving data?
    'what is the difference between training data and serving data',
    -- why would you monitor a model after it's deployed?
    'why would you monitor a model after it s deployed',
    -- explain how you would detect and respond to data drift in production.
    'explain how you would detect and respond to data drift in production',
    -- how would you evaluate an llm feature before shipping it?
    'how would you evaluate an llm feature before shipping it'
  );
