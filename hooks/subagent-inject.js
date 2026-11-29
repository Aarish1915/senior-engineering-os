#!/usr/bin/env node
'use strict';

/**
 * SubagentStart / PreToolUse:Task hook.
 * Guarantees every spawned subagent receives the Core Skill Lock and Independent Disprove Mandate
 * so subagents never run skill-unaware or blindly copy coordinator assumptions.
 */

const { SUBAGENT_LOCK, emitHookContext } = require('./hook-common');

emitHookContext('SubagentStart', SUBAGENT_LOCK);
