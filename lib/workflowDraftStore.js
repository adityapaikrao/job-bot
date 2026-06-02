// Job-scoped draft persistence helpers

function createJobKey(jd) {
  return jd.jobKey || [jd.sourceUrl || '', jd.company || '', jd.jobTitle || ''].join('|');
}

function createEmptyWorkflowDrafts(currentJD) {
  return {
    jobKey: createJobKey(currentJD),
    coverLetter: {
      data: {},
      editedText: ''
    },
    resume: {
      draft: null
    }
  };
}

function loadWorkflowDrafts(currentJD, storedWorkflowDrafts) {
  if (storedWorkflowDrafts && storedWorkflowDrafts.jobKey === createJobKey(currentJD)) {
    return storedWorkflowDrafts;
  }

  return createEmptyWorkflowDrafts(currentJD);
}
