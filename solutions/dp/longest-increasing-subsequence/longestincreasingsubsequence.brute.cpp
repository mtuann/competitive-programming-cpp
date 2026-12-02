// Brute force for Library Checker longest_increasing_subsequence: the O(n^2) recurrence with a parent
// pointer per element (best[i] = 1 + max best[j] over j < i, a[j] < a[i]). The checker uses its K.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    vector<int> best(n, 1), from(n, -1);
    int end = 0;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < i; ++j)
            if (a[j] < a[i] && best[j] + 1 > best[i]) best[i] = best[j] + 1, from[i] = j;
        if (best[i] > best[end]) end = i;
    }
    vector<int> seq;
    for (int i = end; i != -1; i = from[i]) seq.push_back(i);
    reverse(seq.begin(), seq.end());
    cout << seq.size() << '\n';
    for (size_t k = 0; k < seq.size(); ++k) cout << seq[k] << (k + 1 < seq.size() ? ' ' : '\n');
    return 0;
}
