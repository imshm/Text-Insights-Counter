document.addEventListener('DOMContentLoaded', function() {
  const textInput = document.getElementById('text-input');
  const charCount = document.querySelector('#char-count .count-value');
  const wordCount = document.querySelector('#word-count .count-value');
  const paraCount = document.querySelector('#para-count .count-value');
  const sentenceCount = document.querySelector('#sentence-count .count-value');
  const whitespaceCount = document.querySelector('#whitespace-count .count-value');
  const copyBtn = document.getElementById('copy-btn');
  const clearBtn = document.getElementById('clear-btn');
  const themeToggle = document.getElementById('theme-toggle');
  const proToggle = document.getElementById('pro-toggle');
  const proFeatures = document.getElementById('pro-features');
  
  let readingSpeed = 200; // Default words per minute
  let proFeaturesInitialized = false; // Flag to track if PRO features have been initialized
  
  // Load saved theme preference
  if (chrome.storage && chrome.storage.local) {
    chrome.storage.local.get('darkTheme', function(data) {
      if (data.darkTheme) {
        document.body.classList.add('dark-theme');
        document.body.classList.remove('light-theme');
        document.body.setAttribute('data-theme', 'dark');
        themeToggle.checked = true;
      }
    });
    
  // Load pro status - but don't initialize features yet
    chrome.storage.local.get('proStatus', function(data) {
      if (data.proStatus === 'active') {
        document.body.classList.add('proEnabled');
        proToggle.checked = true;
        proFeatures.classList.add('active');
        // We'll initialize PRO features later when interacting with them
        // This prevents unnecessary loading on startup
        
        // Store that we need to load PRO features, but don't load immediately
        window.needsProFeaturesInit = true;
      } else {
        // Ensure PRO is deactivated
        document.body.classList.remove('proEnabled');
        proToggle.checked = false;
        proFeatures.classList.remove('active');
      }
    });
    
    // Load saved text if available
    chrome.storage.local.get('savedText', function(data) {
      if (data.savedText) {
        textInput.value = data.savedText;
        // Use setTimeout to ensure counters animate when popup opens
        setTimeout(() => {
          countText(data.savedText);
          
          // Only initialize PRO features if PRO is enabled and user is interacting with them
          if (document.body.classList.contains('proEnabled') && proToggle.checked) {
            lazyLoadProFeatures();
          }
        }, 300);
      } else {
        // Show welcome animation if no saved text
        document.querySelector('.welcome-message').classList.add('count-animation');
      }
    });
  }

  // Theme toggle
  themeToggle.addEventListener('change', function() {
    if (this.checked) {
      document.body.classList.add('dark-theme');
      document.body.classList.remove('light-theme');
      document.body.setAttribute('data-theme', 'dark');
      if (chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({'darkTheme': true});
      }
      
      // Animation for theme change
      document.querySelectorAll('.count-item').forEach((item, index) => {
        setTimeout(() => {
          item.classList.add('pulse');
          setTimeout(() => {
            item.classList.remove('pulse');
          }, 500);
        }, index * 100);
      });
    } else {
      document.body.classList.add('light-theme');
      document.body.classList.remove('dark-theme');
      document.body.setAttribute('data-theme', 'light');
      if (chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({'darkTheme': false});
      }
      
      // Animation for theme change
      document.querySelectorAll('.count-item').forEach((item, index) => {
        setTimeout(() => {
          item.classList.add('pulse');
          setTimeout(() => {
            item.classList.remove('pulse');
          }, 500);
        }, index * 100);
      });
    }
  });

  // Text input event (PRO features debounced for performance on large text)
  let proDebounceTimer = null;
  textInput.addEventListener('input', function() {
    const text = this.value;
    countText(text);

    // Debounce expensive PRO features
    if (document.body.classList.contains('proEnabled') && proFeaturesInitialized) {
      clearTimeout(proDebounceTimer);
      proDebounceTimer = setTimeout(() => {
        updateReadingTime();
        calculateReadability();
        analyzeCharacterFrequency(text);
        detectHtmlContent(text);
      }, 300);
    }

    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({'savedText': text});
    }

    // Update badge
    const wordCountValue = text.trim() === '' ? 0 : text.trim().split(/\s+/).filter(word => word.length > 0).length;
    chrome.runtime.sendMessage({
      action: 'updateBadge',
      wordCount: wordCountValue
    });
  });
  
  // Initialize PRO features if needed when user interacts with PRO sections
  document.querySelectorAll('.pro-only, #pro-features').forEach(element => {
    element.addEventListener('click', function() {
      if (document.body.classList.contains('proEnabled') && !proFeaturesInitialized && window.needsProFeaturesInit) {
        lazyLoadProFeatures();
      }
    });
  });
  
  // Delayed initialization for PRO features if needed
  setTimeout(() => {
    if (document.body.classList.contains('proEnabled') && window.needsProFeaturesInit) {
      // If PRO is enabled but not yet initialized, do it now with a delay
      // This allows the UI to render first, then load the features in the background
      setTimeout(() => {
        lazyLoadProFeatures();
      }, 1000); // Delay for better user experience
    }
  }, 500);

  // Copy stats button
  copyBtn.addEventListener('click', function() {
    const text = `Characters: ${charCount.textContent}
Words: ${wordCount.textContent}
Paragraphs: ${paraCount.textContent}
Sentences: ${sentenceCount.textContent}
Whitespace: ${whitespaceCount.textContent}`;
    
    navigator.clipboard.writeText(text).then(function() {
      copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
      copyBtn.classList.add('pulse');

      // Show toast notification
      const toast = document.createElement('div');
      toast.className = 'toast-notification';
      toast.innerHTML = '<i class="fas fa-check-circle"></i> Stats copied to clipboard!';
      document.body.appendChild(toast);

      // Animate toast
      setTimeout(() => {
        toast.classList.add('show-toast');
      }, 10);

      // Remove toast after animation
      setTimeout(() => {
        toast.classList.remove('show-toast');
        setTimeout(() => {
          document.body.removeChild(toast);
        }, 300);
      }, 2000);

      setTimeout(function() {
        copyBtn.innerHTML = '<i class="fas fa-copy"></i> Copy Stats';
        copyBtn.classList.remove('pulse');
      }, 2000);
    }).catch(function() {
      showToast('Failed to copy to clipboard', 'error');
    });
  });

  // Clear button
  clearBtn.addEventListener('click', function() {
    textInput.value = '';
    countText('');
    
    // Only update PRO features if PRO is enabled and initialized
    if (document.body.classList.contains('proEnabled') && proFeaturesInitialized) {
      updateReadingTime();
      calculateReadability();
      analyzeCharacterFrequency('');
      detectHtmlContent('');
    }
    
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({'savedText': ''});
    }
    
    // Update badge
    chrome.runtime.sendMessage({
      action: 'updateBadge',
      wordCount: 0
    });
    
    clearBtn.classList.add('pulse');
    setTimeout(function() {
      clearBtn.classList.remove('pulse');
    }, 500);
  });
  
  // Pro toggle - modified to lazily load PRO features
  proToggle.addEventListener('change', function() {
    if (this.checked) {
      activatePro();
    } else {
      deactivatePro();
    }
  });
  
  // Check if this popup was triggered by a context menu count
  chrome.runtime.sendMessage({ action: 'getSelectedText' }, function(response) {
    if (response && response.text) {
      textInput.value = response.text;
      countText(response.text);
      
      // Only initialize and update PRO features if PRO is enabled
      if (document.body.classList.contains('proEnabled') && proToggle.checked) {
        lazyLoadProFeatures();
      }
      
      if (chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({'savedText': response.text});
      }
    }
  });
  
  // New function to lazily load PRO features with better loading indicators
  function lazyLoadProFeatures() {
    if (!proFeaturesInitialized) {
      // Disable the PRO toggle while loading
      proToggle.disabled = true;
      document.querySelector('.pro-toggle').classList.add('loading');
      
      // Create and show a loading overlay
      const loadingOverlay = document.createElement('div');
      loadingOverlay.className = 'loading-overlay';
      loadingOverlay.innerHTML = `
        <div class="loading-content">
          <div class="loading-spinner"></div>
          <div class="loading-message">Loading PRO features...</div>
        </div>
      `;
      document.body.appendChild(loadingOverlay);
      
      // Add skeleton loading placeholders to PRO containers
      document.querySelectorAll('.pro-only').forEach(container => {
        const headerHeight = container.querySelector('h3').offsetHeight;
        const containerHeight = container.offsetHeight - headerHeight - 30; // Adjust for padding
        
        // Create placeholder content
        const placeholder = document.createElement('div');
        placeholder.className = 'pro-feature-placeholder';
        
        // Add multiple skeleton lines based on container height
        const linesCount = Math.max(3, Math.floor(containerHeight / 25));
        for (let i = 0; i < linesCount; i++) {
          const skeletonLine = document.createElement('div');
          skeletonLine.className = 'pro-feature-loading';
          // Vary the width randomly for a more natural look
          skeletonLine.style.width = (60 + Math.random() * 40) + '%';
          placeholder.appendChild(skeletonLine);
        }
        
        // Store original content and replace with placeholder
        const contentElements = Array.from(container.children).filter(el => !el.matches('h3'));
        container._originalContent = contentElements.map(el => el.outerHTML).join('');
        contentElements.forEach(el => el.style.display = 'none');
        
        // Append placeholder after the header
        container.appendChild(placeholder);
      });
      
      // Show the loading overlay with animation
      setTimeout(() => {
        loadingOverlay.classList.add('show');
      }, 10);
      
      // Initialize PRO features with a slight delay to allow UI to remain responsive
      setTimeout(() => {
        // Initialize all PRO features
        updateReadingTime();
        calculateReadability();
        initializeProFeatures(textInput.value);
        proFeaturesInitialized = true;
        
        // Remove loading overlay with animation
        loadingOverlay.classList.remove('show');
        setTimeout(() => {
          document.body.removeChild(loadingOverlay);
        }, 300);
        
        // Remove all skeleton loaders and restore original content
        document.querySelectorAll('.pro-only').forEach(container => {
          const placeholder = container.querySelector('.pro-feature-placeholder');
          if (placeholder) {
            container.removeChild(placeholder);
          }
          
          // Show all original content elements
          Array.from(container.children).forEach(el => {
            el.style.display = '';
          });
        });
        
        // Re-enable the PRO toggle
        proToggle.disabled = false;
        document.querySelector('.pro-toggle').classList.remove('loading');
        
        // Show success toast
        showToast('PRO features loaded successfully!', 'success');
      }, 800); // Slightly longer delay for a smoother effect and to ensure the animation is visible
    }
  }
  
  // Listen for changes in reading speed
  document.querySelectorAll('input[name="reading-speed"]').forEach(input => {
    input.addEventListener('change', function() {
      readingSpeed = parseInt(this.value);
      updateReadingTime();
    });
  });

  // Function to count text metrics
  function countText(text) {
    // Count characters (with and without spaces)
    const charWithSpaces = text.length;
    
    // Count words - improved to handle more whitespace cases
    const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).filter(word => word.length > 0).length;
    
    // Count paragraphs - improved to handle different line break types
    const paragraphs = text.trim() === '' ? 0 : text.trim().split(/\n+/).filter(para => para.trim() !== '').length;
    
    // Count sentences - improved to handle more sentence endings
    const sentences = text.trim() === '' ? 0 : 
      text.trim().split(/[.!?…]+(?=\s+|$)/).filter(sent => sent.trim() !== '').length;
    
    // Count whitespace - all types
    const whitespace = text.length - text.replace(/\s/g, '').length;
    
    // Apply animations with a slight delay between each for better visual effect
    setTimeout(() => animateCount(charCount, charWithSpaces), 0);
    setTimeout(() => animateCount(wordCount, words), 100);
    setTimeout(() => animateCount(sentenceCount, sentences), 200);
    setTimeout(() => animateCount(whitespaceCount, whitespace), 300);
    setTimeout(() => animateCount(paraCount, paragraphs), 400);
  }
  
  // Format number with commas
  function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  // Animate count values with digit animation
  function animateCount(element, newValue) {
    const currentValue = parseInt(element.textContent.replace(/,/g, ''));
    
    if (currentValue !== newValue) {
      // Create temporary span for animation
      const span = document.createElement('span');
      span.classList.add('digit-animation');
      span.textContent = formatNumber(newValue);
      
      // Clear the element and append the animated span
      element.innerHTML = '';
      element.appendChild(span);
      
      // Remove animation class after animation completes
      setTimeout(() => {
        element.innerHTML = formatNumber(newValue);
      }, 500);
    } else {
      element.textContent = formatNumber(newValue);
    }
  }
  
  // Update reading time
  function updateReadingTime() {
    if (!document.body.classList.contains('proEnabled')) return;
    
    const text = textInput.value;
    if (!text.trim()) {
      document.querySelector('.reading-time-value').textContent = '0 min 0 sec';
      document.querySelector('.time-bar-fill').style.width = '0%';
      return;
    }
    
    // Count words for reading time calculation
    const words = text.trim().split(/\s+/).filter(word => word.length > 0).length;
    
    // Calculate reading time in seconds
    const seconds = Math.ceil((words / readingSpeed) * 60);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    // Update display
    document.querySelector('.reading-time-value').textContent = 
      `${minutes} min ${remainingSeconds} sec`;
    
    // Animate time bar - max 5 minutes (300 seconds) for full bar
    let percentage = Math.min((seconds / 300) * 100, 100);
    document.querySelector('.time-bar-fill').style.width = `${percentage}%`;
  }
  
  // Calculate readability
  function calculateReadability() {
    if (!document.body.classList.contains('proEnabled')) return;
    
    const text = textInput.value.trim();
    if (!text) {
      resetReadabilityMetrics();
      return;
    }
    
    // Count words, sentences, and syllables
    const words = text.split(/\s+/).filter(word => word.length > 0);
    if (words.length === 0) {
      resetReadabilityMetrics();
      return;
    }
    
    const sentences = text.split(/[.!?…]+(?=\s+|$)/).filter(sent => sent.trim() !== '');
    if (sentences.length === 0) {
      resetReadabilityMetrics();
      return;
    }
    
    // Calculate metrics - ensure integers for character-related counts
    const totalCharacters = words.join('').length;
    const avgWordLength = Math.round(totalCharacters / words.length);
    const avgSentenceLength = Math.round(words.length / sentences.length);
    
    // Count syllables and complex words
    let totalSyllables = 0;
    let complexWords = 0;
    
    words.forEach(word => {
      const syllableCount = countSyllables(word);
      totalSyllables += syllableCount;
      if (syllableCount >= 3) {
        complexWords++;
      }
    });
    
    // Keep the percentage with some precision for better display
    const complexWordsPercentage = ((complexWords / words.length) * 100).toFixed(0) + '%';
    
    // Calculate Flesch Reading Ease score
    const flesch = 206.835 - (1.015 * (words.length / sentences.length)) - (84.6 * (totalSyllables / words.length));
    const fleschScore = Math.min(Math.max(Math.round(flesch), 0), 100);
    
    // Calculate approximate grade level (Flesch-Kincaid)
    const fleschKincaid = 0.39 * (words.length / sentences.length) + 11.8 * (totalSyllables / words.length) - 15.59;
    const gradeLevel = Math.min(Math.max(Math.round(fleschKincaid), 1), 18);
    
    // Update UI
    document.getElementById('flesch-score').textContent = fleschScore;
    document.getElementById('grade-level').textContent = gradeLevel;
    document.getElementById('avg-word-length').textContent = avgWordLength + ' chars';
    document.getElementById('avg-sentence-length').textContent = avgSentenceLength + ' words';
    document.getElementById('complex-words').textContent = complexWordsPercentage;
    
    // Update gauges and descriptions
    updateFleschGauge(fleschScore);
    updateGradeGauge(gradeLevel);
  }
  
  function resetReadabilityMetrics() {
    document.getElementById('flesch-score').textContent = '-';
    document.getElementById('grade-level').textContent = '-';
    document.getElementById('avg-word-length').textContent = '-';
    document.getElementById('avg-sentence-length').textContent = '-';
    document.getElementById('complex-words').textContent = '-';
    document.getElementById('flesch-gauge').style.width = '0%';
    document.getElementById('grade-gauge').style.width = '0%';
    document.getElementById('flesch-desc').textContent = '-';
    document.getElementById('grade-desc').textContent = '-';
  }
  
  function updateFleschGauge(score) {
    const gauge = document.getElementById('flesch-gauge');
    const desc = document.getElementById('flesch-desc');
    
    // Set width based on score (0-100)
    gauge.style.width = score + '%';
    
    // Set color and description based on score
    if (score >= 90) {
      gauge.style.backgroundColor = '#34a853'; // Green
      desc.textContent = 'Very Easy';
    } else if (score >= 80) {
      gauge.style.backgroundColor = '#34a853'; // Green
      desc.textContent = 'Easy';
    } else if (score >= 70) {
      gauge.style.backgroundColor = '#fbbc05'; // Yellow
      desc.textContent = 'Fairly Easy';
    } else if (score >= 60) {
      gauge.style.backgroundColor = '#fbbc05'; // Yellow
      desc.textContent = 'Standard';
    } else if (score >= 50) {
      gauge.style.backgroundColor = '#fa7b17'; // Orange
      desc.textContent = 'Fairly Difficult';
    } else if (score >= 30) {
      gauge.style.backgroundColor = '#ea4335'; // Red
      desc.textContent = 'Difficult';
    } else {
      gauge.style.backgroundColor = '#ea4335'; // Red
      desc.textContent = 'Very Difficult';
    }
  }
  
  function updateGradeGauge(grade) {
    const gauge = document.getElementById('grade-gauge');
    const desc = document.getElementById('grade-desc');
    
    // Set width based on grade (1-18, where 18 is graduate level)
    const percentage = Math.min((grade / 18) * 100, 100);
    gauge.style.width = percentage + '%';
    
    // Set color and description based on grade
    if (grade <= 6) {
      gauge.style.backgroundColor = '#34a853'; // Green
      desc.textContent = 'Elementary';
    } else if (grade <= 8) {
      gauge.style.backgroundColor = '#4285f4'; // Blue
      desc.textContent = 'Middle School';
    } else if (grade <= 12) {
      gauge.style.backgroundColor = '#fbbc05'; // Yellow
      desc.textContent = 'High School';
    } else if (grade <= 16) {
      gauge.style.backgroundColor = '#fa7b17'; // Orange
      desc.textContent = 'College';
    } else {
      gauge.style.backgroundColor = '#ea4335'; // Red
      desc.textContent = 'Graduate';
    }
  }
  
  // Helper function to count syllables in a word
  function countSyllables(word) {
    word = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!word) return 0;
    
    // Special cases
    if (word.length <= 3) return 1;
    
    // Remove ending 'e', except for -le
    word = word.replace(/(?:[^l]e|ed|es)$/, '');
    
    // Count vowel groups
    const matches = word.match(/[aeiouy]+/g);
    return matches ? matches.length : 1;
  }
  
  function activatePro() {
    // Add activation animation to PRO toggle
    const proLabel = document.querySelector('.pro-label');
    proLabel.classList.add('pulse');
    
    // Add proEnabled class to body for CSS visibility
    document.body.classList.add('proEnabled');
    proToggle.checked = true;
    
    // Show the PRO features list with animation
    proFeatures.classList.add('active');
    
    // Animate the PRO features appearance
    const featureItems = proFeatures.querySelectorAll('.pro-feature-item');
    featureItems.forEach((item, index) => {
      item.style.opacity = '0';
      item.style.transform = 'translateY(10px)';
      
      setTimeout(() => {
        item.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        item.style.opacity = '1';
        item.style.transform = 'translateY(0)';
      }, 100 + (index * 50));
    });
    
    // Save pro status immediately
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({'proStatus': 'active'});
    }
    
    // Show initial activation toast
    showToast('<i class="fas fa-crown"></i> Activating PRO features...', 'info');
    
    // After a brief pause to show the activation message, lazy load features
    setTimeout(() => {
      // Now load all PRO features
      lazyLoadProFeatures();
      
      // Remove animation from PRO label
      setTimeout(() => {
        proLabel.classList.remove('pulse');
      }, 1000);
    }, 500);
  }
  
  function deactivatePro() {
    // Remove all PRO classes and reset state
    document.body.classList.remove('proEnabled');
    proFeatures.classList.remove('active');
    proToggle.checked = false;
    proFeaturesInitialized = false; // Reset the initialization flag
    window.needsProFeaturesInit = false; // Reset the needs init flag
    
    // Clear any PRO-related cached data
    window.frequencyTabsInitialized = false;
    window.htmlExclusionInitialized = false;
    window.historyFeatureInitialized = false;
    window.advancedFilteringInitialized = false;
    
    // Clear any displayed PRO feature data
    clearProFeatureData();
    
    // Save pro status
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({'proStatus': 'inactive'});
    }
    
    // Show toast notification
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.backgroundColor = 'rgba(234, 67, 53, 0.9)';
    toast.innerHTML = '<i class="fas fa-info-circle"></i> PRO features deactivated';
    document.body.appendChild(toast);
    
    // Animate toast
    setTimeout(() => {
      toast.classList.add('show-toast');
    }, 10);
    
    // Remove toast after animation
    setTimeout(() => {
      toast.classList.remove('show-toast');
      setTimeout(() => {
        document.body.removeChild(toast);
      }, 300);
    }, 2000);
  }
  
  // New function to clear PRO feature data
  function clearProFeatureData() {
    // Clear character frequency data
    document.getElementById('frequency-chart').innerHTML = '';
    const topChars = document.querySelector('.top-characters');
    if (topChars) {
      topChars.innerHTML = '';
    }
    
    // Reset readability metrics
    resetReadabilityMetrics();
    
    // Clear HTML detection data
    const htmlTagsCount = document.getElementById('html-tags-count');
    const codeBlocksCount = document.getElementById('code-blocks-count');
    if (htmlTagsCount) htmlTagsCount.textContent = '0';
    if (codeBlocksCount) codeBlocksCount.textContent = '0';
    
    // Clear reading time
    const readingTimeValue = document.querySelector('.reading-time-value');
    const timeBarFill = document.querySelector('.time-bar-fill');
    if (readingTimeValue) readingTimeValue.textContent = '0 min 0 sec';
    if (timeBarFill) timeBarFill.style.width = '0%';
  }
  
  // Character Frequency Analysis Implementation
  function analyzeCharacterFrequency(text) {
    // Store current data in window scope for tab switching
    window.currentFrequencyData = {
      letters: {},
      punctuation: {},
      symbols: {}
    };
    
    if (!text) {
      // Clear the chart and show "no data" message
      const chartElement = document.getElementById('frequency-chart');
      if (chartElement) {
        chartElement.innerHTML = '<div class="no-data">No data to display</div>';
      }
      
      const topChars = document.querySelector('.top-characters');
      if (topChars) {
        topChars.innerHTML = '';
      }
      
      // Make sure we reset the tab data
      setupFrequencyTabs(window.currentFrequencyData.letters, 
                         window.currentFrequencyData.punctuation, 
                         window.currentFrequencyData.symbols);
      return;
    }
    
    // Categorize characters
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      
      if (/[a-zA-Z]/.test(char)) {
        // Letters
        const lowerChar = char.toLowerCase();
        window.currentFrequencyData.letters[lowerChar] = 
          (window.currentFrequencyData.letters[lowerChar] || 0) + 1;
      } else if (/[.,!?;:'"()[\]{}]/.test(char)) {
        // Punctuation
        window.currentFrequencyData.punctuation[char] = 
          (window.currentFrequencyData.punctuation[char] || 0) + 1;
      } else if (!/\s/.test(char) && /\S/.test(char)) {
        // Symbols (non-whitespace, non-letters, non-punctuation)
        window.currentFrequencyData.symbols[char] = 
          (window.currentFrequencyData.symbols[char] || 0) + 1;
      }
    }
    
    // Update the UI with the currently active tab
    const activeTab = document.querySelector('.frequency-tab.active');
    if (activeTab) {
      const tabType = activeTab.getAttribute('data-tab');
      updateFrequencyChart(tabType, window.currentFrequencyData[tabType]);
    } else {
      // Default to letters tab if nothing is active
      updateFrequencyChart('letters', window.currentFrequencyData.letters);
    }
    
    // Set up tab listeners if not already set
    setupFrequencyTabs(window.currentFrequencyData.letters, 
                       window.currentFrequencyData.punctuation, 
                       window.currentFrequencyData.symbols);
  }

  function setupFrequencyTabs(letters, punctuation, symbols) {
    // Make sure we store a reference to the current data
    if (!window.currentFrequencyData) {
      window.currentFrequencyData = { letters, punctuation, symbols };
    }
    
    // One-time setup for the tab listeners
    if (!window.frequencyTabsInitialized) {
      document.querySelectorAll('.frequency-tab').forEach(tab => {
        tab.addEventListener('click', function() {
          // Remove active class from all tabs
          document.querySelectorAll('.frequency-tab').forEach(t => t.classList.remove('active'));
          
          // Add active class to the clicked tab
          this.classList.add('active');
          
          // Show the appropriate data from the current data object
          const tabType = this.getAttribute('data-tab');
          if (window.currentFrequencyData) {
            updateFrequencyChart(tabType, window.currentFrequencyData[tabType]);
          } else {
            // Handle case where no data exists (should show empty chart)
            updateFrequencyChart(tabType, {});
          }
        });
      });
      
      window.frequencyTabsInitialized = true;
    } else {
      // Update the current data reference if tabs are already initialized
      window.currentFrequencyData = { letters, punctuation, symbols };
    }
  }

  function updateFrequencyChart(type, data) {
    // Sort characters by frequency
    const sortedChars = Object.keys(data).sort((a, b) => data[b] - data[a]);
    
    // Get the chart element
    const chartElement = document.getElementById('frequency-chart');
    chartElement.innerHTML = '';
    
    // Check if there's any data to show
    if (sortedChars.length === 0) {
      chartElement.innerHTML = `<div class="no-data">No ${type} found in text</div>`;
      
      // Also clear the top characters section
      const topChars = document.querySelector('.top-characters');
      topChars.innerHTML = '';
      return;
    }
    
    // Get total count for percentage calculation
    const totalCount = Object.values(data).reduce((sum, count) => sum + count, 0);
    
    // Display top 15 characters
    const charsToShow = sortedChars.slice(0, 15);
    
    // Find max count for scaling
    const maxCount = data[charsToShow[0]];
    
    // Create bars for chart
    charsToShow.forEach(char => {
      const count = data[char];
      const percentage = (count / totalCount) * 100;
      const barHeight = (count / maxCount) * 100;
      
      const bar = document.createElement('div');
      bar.className = 'frequency-bar';
      bar.style.height = `${barHeight}%`;
      bar.setAttribute('title', `${char}: ${count} (${percentage.toFixed(1)}%)`);
      
      const label = document.createElement('div');
      label.className = 'frequency-bar-label';
      label.textContent = char;
      
      bar.appendChild(label);
      chartElement.appendChild(bar);
    });
    
    // Update top 5 characters details
    const topChars = document.querySelector('.top-characters');
    topChars.innerHTML = '';
    
    sortedChars.slice(0, 5).forEach(char => {
      const count = data[char];
      const percentage = (count / totalCount) * 100;
      
      const charElement = document.createElement('div');
      charElement.className = 'top-character';
      charElement.innerHTML = `
        <div class="character-info">
          <div class="character">${char === ' ' ? '␣' : char}</div>
          <div class="character-count">${count}</div>
        </div>
        <div class="character-bar">
          <div class="character-bar-fill" style="width: ${percentage}%"></div>
        </div>
      `;
      topChars.appendChild(charElement);
    });
  }

  // HTML Detection Implementation
  function detectHtmlContent(text) {
    if (!text) {
      // Clear counts if no text
      document.getElementById('html-tags-count').textContent = '0';
      document.getElementById('code-blocks-count').textContent = '0';
      return;
    }
    
    // Count HTML tags
    const htmlTagsMatch = text.match(/<[^>]+>/g);
    const htmlTagsCount = htmlTagsMatch ? htmlTagsMatch.length : 0;
    
    // Count code blocks (simple detection)
    const codeBlocksMatch = text.match(/<code>.*?<\/code>/gs) || 
                           text.match(/```.*?```/gs) ||
                           text.match(/<pre>.*?<\/pre>/gs);
    const codeBlocksCount = codeBlocksMatch ? codeBlocksMatch.length : 0;
    
    // Update UI
    document.getElementById('html-tags-count').textContent = htmlTagsCount;
    document.getElementById('code-blocks-count').textContent = codeBlocksCount;
    
    // Set up HTML exclusion listener if not already set
    setupHtmlExclusionListener(text);
    
    return {
      htmlTagsCount,
      codeBlocksCount,
      hasHtml: htmlTagsCount > 0
    };
  }

  function setupHtmlExclusionListener(text) {
    // One-time setup for HTML exclusion checkbox
    if (!window.htmlExclusionInitialized) {
      const excludeHtmlCheckbox = document.getElementById('exclude-html');
      excludeHtmlCheckbox.addEventListener('change', function() {
        if (this.checked) {
          // Extract plain text
          extractPlainText(textInput.value);
        } else {
          // Restore original text
          if (window.originalHtmlText) {
            textInput.value = window.originalHtmlText;
            countText(window.originalHtmlText);
            window.originalHtmlText = null;
          }
        }
      });
      
      // Extract text button
      const extractTextBtn = document.getElementById('extract-text-btn');
      extractTextBtn.addEventListener('click', function() {
        extractPlainText(textInput.value);
        excludeHtmlCheckbox.checked = true;
      });
      
      window.htmlExclusionInitialized = true;
    }
  }

  function extractPlainText(html) {
    // Save original text first time
    if (!window.originalHtmlText) {
      window.originalHtmlText = html;
    }
    
    // Parse HTML safely using DOMParser (does not execute scripts)
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    let plainText = doc.body.textContent || '';
    
    // Update textarea
    textInput.value = plainText;
    
    // Recount
    countText(plainText);
    
    // Show toast notification
    showToast('HTML tags removed!', 'success');
    
    return plainText;
  }

  // History & Comparison Implementation
  function setupHistoryFeature() {
    if (!window.historyFeatureInitialized) {
      // Set up save button
      const saveTextBtn = document.getElementById('save-text-btn');
      saveTextBtn.addEventListener('click', function() {
        saveCurrentTextToHistory();
      });
      
      // Set up compare button
      const compareBtn = document.getElementById('compare-btn');
      compareBtn.addEventListener('click', function() {
        compareSelectedItems();
      });
      
      // Load existing history
      loadTextHistory();
      
      window.historyFeatureInitialized = true;
    }
  }

  function saveCurrentTextToHistory() {
    const text = textInput.value.trim();
    
    if (!text) {
      showToast('Nothing to save! Add some text first.', 'warning');
      return;
    }
    
    // Create a history item
    const historyItem = {
      id: Date.now(),
      text: text,
      preview: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
      date: new Date().toLocaleString(),
      stats: {
        chars: text.length,
        words: text.trim().split(/\s+/).filter(word => word.length > 0).length,
        sentences: text.trim().split(/[.!?…]+(?=\s+|$)/).filter(sent => sent.trim() !== '').length,
        paragraphs: text.trim().split(/\n+/).filter(para => para.trim() !== '').length
      }
    };
    
    // Get existing history
    let history = [];
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.get('textHistory', function(data) {
        if (data.textHistory) {
          history = data.textHistory;
        }
        
        // Add new item
        history.unshift(historyItem);
        
        // Limit to 5 items
        if (history.length > 5) {
          history = history.slice(0, 5);
        }
        
        // Save back to storage
        chrome.storage.local.set({'textHistory': history});
        
        // Update UI
        updateHistoryList(history);
        
        showToast('Text saved to history!', 'success');
      });
    }
  }

  function loadTextHistory() {
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.get('textHistory', function(data) {
        if (data.textHistory && data.textHistory.length > 0) {
          updateHistoryList(data.textHistory);
        }
      });
    }
  }

  function updateHistoryList(history) {
    const historyList = document.getElementById('history-list');
    
    // Clear current list
    historyList.innerHTML = '';
    
    if (history.length === 0) {
      historyList.innerHTML = '<div class="empty-history">No saved entries yet</div>';
      return;
    }
    
    // Add each history item
    history.forEach(item => {
      const historyItem = document.createElement('div');
      historyItem.className = 'history-item';
      historyItem.setAttribute('data-id', item.id);
      
      // Updated HTML structure with metadata on top and left-aligned text preview
      historyItem.innerHTML = `
        <div class="history-meta">
          <div class="history-date">${item.date}</div>
          <div class="history-words">${item.stats.words} words</div>
        </div>
        <div class="history-preview">${item.preview}</div>
      `;
      
      // Add click handler
      historyItem.addEventListener('click', function() {
        this.classList.toggle('selected');
        
        // Enable/disable compare button based on selection
        const selectedItems = document.querySelectorAll('.history-item.selected');
        document.getElementById('compare-btn').disabled = selectedItems.length !== 2;
      });
      
      historyList.appendChild(historyItem);
    });
  }

  function compareSelectedItems() {
    const selectedItems = document.querySelectorAll('.history-item.selected');
    
    if (selectedItems.length !== 2) {
      return;
    }
    
    // Get selected IDs
    const id1 = selectedItems[0].getAttribute('data-id');
    const id2 = selectedItems[1].getAttribute('data-id');
    
    // Get history data
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.get('textHistory', function(data) {
        if (data.textHistory) {
          const item1 = data.textHistory.find(item => item.id.toString() === id1);
          const item2 = data.textHistory.find(item => item.id.toString() === id2);
          
          if (item1 && item2) {
            showComparisonResults(item1, item2);
          }
        }
      });
    }
  }

  function showComparisonResults(item1, item2) {
    // Create and show a comparison popup
    const comparisonOverlay = document.createElement('div');
    comparisonOverlay.className = 'comparison-overlay';
    
    // Calculate differences
    const charDiff = item2.stats.chars - item1.stats.chars;
    const wordDiff = item2.stats.words - item1.stats.words;
    const sentenceDiff = item2.stats.sentences - item1.stats.sentences;
    const paraDiff = item2.stats.paragraphs - item1.stats.paragraphs;
    
    // Format differences with +/- sign
    const formatDiff = (diff) => diff > 0 ? `+${diff}` : diff;
    
    comparisonOverlay.innerHTML = `
      <div class="comparison-modal">
        <div class="comparison-header">
          <h3>Text Comparison</h3>
          <div class="comparison-close"><i class="fas fa-times"></i></div>
        </div>
        <div class="comparison-content">
          <div class="comparison-item">
            <div class="comparison-label">Characters</div>
            <div class="comparison-values">
              <div>${item1.stats.chars}</div>
              <div>${item2.stats.chars}</div>
              <div class="comparison-diff ${charDiff > 0 ? 'positive' : charDiff < 0 ? 'negative' : ''}">${formatDiff(charDiff)}</div>
            </div>
          </div>
          <div class="comparison-item">
            <div class="comparison-label">Words</div>
            <div class="comparison-values">
              <div>${item1.stats.words}</div>
              <div>${item2.stats.words}</div>
              <div class="comparison-diff ${wordDiff > 0 ? 'positive' : wordDiff < 0 ? 'negative' : ''}">${formatDiff(wordDiff)}</div>
            </div>
          </div>
          <div class="comparison-item">
            <div class="comparison-label">Sentences</div>
            <div class="comparison-values">
              <div>${item1.stats.sentences}</div>
              <div>${item2.stats.sentences}</div>
              <div class="comparison-diff ${sentenceDiff > 0 ? 'positive' : sentenceDiff < 0 ? 'negative' : ''}">${formatDiff(sentenceDiff)}</div>
            </div>
          </div>
          <div class="comparison-item">
            <div class="comparison-label">Paragraphs</div>
            <div class="comparison-values">
              <div>${item1.stats.paragraphs}</div>
              <div>${item2.stats.paragraphs}</div>
              <div class="comparison-diff ${paraDiff > 0 ? 'positive' : paraDiff < 0 ? 'negative' : ''}">${formatDiff(paraDiff)}</div>
            </div>
          </div>
        </div>
        <div class="comparison-actions">
          <button class="comparison-close-btn">Close</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(comparisonOverlay);
    
    // Add close handlers
    comparisonOverlay.querySelector('.comparison-close').addEventListener('click', function() {
      document.body.removeChild(comparisonOverlay);
    });
    
    comparisonOverlay.querySelector('.comparison-close-btn').addEventListener('click', function() {
      document.body.removeChild(comparisonOverlay);
    });
    
    // Show the overlay with animation
    setTimeout(() => {
      comparisonOverlay.classList.add('show');
    }, 10);
  }

  // Advanced Filtering Implementation
  function setupAdvancedFiltering() {
    if (!window.advancedFilteringInitialized) {
      // Apply filters button
      const applyFiltersBtn = document.getElementById('apply-filters-btn');
      applyFiltersBtn.addEventListener('click', function() {
        applyTextFilters();
      });
      
      // Reset button
      const resetFiltersBtn = document.getElementById('reset-filters-btn');
      resetFiltersBtn.addEventListener('click', function() {
        resetTextFilters();
      });
      
      window.advancedFilteringInitialized = true;
    }
  }

  function applyTextFilters() {
    let text = textInput.value;
    let originalText = text;
    let filtersApplied = false;
    
    // Remove punctuation
    if (document.getElementById('filter-punctuation').checked) {
      text = text.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, '');
      filtersApplied = true;
    }
    
    // Remove numbers
    if (document.getElementById('filter-numbers').checked) {
      text = text.replace(/\d+/g, '');
      filtersApplied = true;
    }
    
    // Remove common words (stop words)
    if (document.getElementById('filter-stopwords').checked) {
      const stopWords = ['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 'to', 'by', 'in', 'of', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'shall', 'should', 'may', 'might', 'must', 'can', 'could', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'this', 'that', 'these', 'those'];
      
      // Create a regex to match whole words only
      const stopWordsRegex = new RegExp('\\b(' + stopWords.join('|') + ')\\b', 'gi');
      text = text.replace(stopWordsRegex, '');
      filtersApplied = true;
    }
    
    // Clean up multiple spaces
    if (filtersApplied) {
      text = text.replace(/\s+/g, ' ').trim();
      
      // Update textarea
      textInput.value = text;
      
      // Recount
      countText(text);
      
      // Save original text if this is the first filter application
      if (!window.originalFilterText) {
        window.originalFilterText = originalText;
      }
      
      showToast('Filters applied successfully!', 'success');
    }
  }

  function resetTextFilters() {
    // Restore original text if it exists
    if (window.originalFilterText) {
      textInput.value = window.originalFilterText;
      countText(window.originalFilterText);
      window.originalFilterText = null;
      
      // Uncheck filter options
      document.getElementById('filter-punctuation').checked = false;
      document.getElementById('filter-numbers').checked = false;
      document.getElementById('filter-stopwords').checked = false;
      
      showToast('Filters reset successfully!', 'success');
    }
  }

  // Helper function for showing toast notifications
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    
    // Set color based on type
    if (type === 'warning') {
      toast.style.backgroundColor = 'rgba(251, 188, 5, 0.9)';
    } else if (type === 'error') {
      toast.style.backgroundColor = 'rgba(234, 67, 53, 0.9)';
    } else if (type === 'info') {
      toast.style.backgroundColor = 'rgba(66, 133, 244, 0.9)';
    }
    
    // Set icon based on type
    let icon = 'check-circle';
    if (type === 'warning') icon = 'exclamation-circle';
    if (type === 'error') icon = 'times-circle';
    if (type === 'info') icon = 'info-circle';
    
    // Support for HTML content in message
    if (message.includes('<')) {
      toast.innerHTML = message;
      // Add icon if not already in the message
      if (!message.includes('fa-')) {
        toast.innerHTML = `<i class="fas fa-${icon}"></i> ${message}`;
      }
    } else {
      toast.innerHTML = `<i class="fas fa-${icon}"></i> ${message}`;
    }
    
    document.body.appendChild(toast);
    
    // Animate toast
    setTimeout(() => {
      toast.classList.add('show-toast');
    }, 10);
    
    // Remove toast after animation
    setTimeout(() => {
      toast.classList.remove('show-toast');
      setTimeout(() => {
        document.body.removeChild(toast);
      }, 300);
    }, 3000);
  }

  // Function to initialize all PRO features
  function initializeProFeatures(text) {
    analyzeCharacterFrequency(text);
    detectHtmlContent(text);
    setupHistoryFeature();
    setupAdvancedFiltering();
  }
})