// Brute force for X-Fast Dictionary (repo benchmark): an unsorted vector of keys and linear scans.
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    vector<long long> keys;
    while (q--) {
        char op;
        long long x;
        scanf(" %c %lld", &op, &x);
        int at = -1;
        for (int i = 0; i < (int)keys.size(); i++)
            if (keys[i] == x) at = i;
        if (op == '+') {
            if (at < 0) keys.push_back(x);
        } else if (op == '-') {
            if (at >= 0) keys.erase(keys.begin() + at);
        } else if (op == '?') printf("%d\n", at >= 0 ? 1 : 0);
        else {
            long long best = -1;
            for (long long k : keys) {
                if (op == '<' && k < x && (best < 0 || k > best)) best = k;
                if (op == '>' && k > x && (best < 0 || k < best)) best = k;
            }
            printf("%lld\n", best);
        }
    }
    return 0;
}
