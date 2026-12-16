PREVIEW_EXPIRES := 30d

# This board's task ids first, so a working branch's full version is `LAU-12+<sha>`.
VERSION_TASK_PREFIXES := LAU LM OPS

include make/common.mk make/deploy.mk
